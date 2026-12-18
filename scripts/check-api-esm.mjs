import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = await mkdtemp(join(tmpdir(), 'kanemichi-api-esm-'));
const entry = 'api/index.ts';
const visited = new Set();

function moduleSpecifiers(source) {
  const specifiers = [];
  function visit(node) {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      specifiers.push(node.moduleSpecifier);
    } else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) {
      specifiers.push(node.argument.literal);
    } else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      specifiers.push(node.arguments[0]);
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  return specifiers
    .filter(node => node && ts.isStringLiteralLike(node))
    .map(node => node.text)
    .filter(specifier => specifier.startsWith('./') || specifier.startsWith('../'));
}

async function emit(file) {
  if (visited.has(file)) return;
  visited.add(file);

  const fileName = relative(root, file);
  const input = await readFile(file, 'utf8');
  const source = ts.createSourceFile(fileName, input, ts.ScriptTarget.ESNext, true);
  for (const specifier of moduleSpecifiers(source)) {
    if (extname(specifier) !== '.js') {
      throw new Error(`${fileName}: relative specifier "${specifier}" must end in .js`);
    }
    const dependency = resolve(dirname(file), specifier.replace(/\.js$/, '.ts'));
    try {
      await emit(dependency);
    } catch (error) {
      if (error.code === 'ENOENT' && error.path === dependency) {
        throw new Error(`${fileName}: cannot resolve relative specifier "${specifier}"`, { cause: error });
      }
      throw error;
    }
  }

  const destination = join(output, fileName.replace(/\.ts$/, '.js'));
  const { outputText } = ts.transpileModule(input, {
    fileName,
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, outputText);
}

try {
  await emit(resolve(root, entry));
  await writeFile(join(output, 'package.json'), '{"type":"module"}');
  await symlink(join(root, 'node_modules'), join(output, 'node_modules'), 'junction');

  process.env.NODE_ENV = 'production';
  process.env.VERCEL = '1';
  process.env.GEMINI_API_KEY = 'dummy';
  process.env.CLOUDFLARE_ACCOUNT_ID = 'dummy';
  process.env.CLOUDFLARE_AI_TOKEN = 'dummy';
  process.env.DOTENV_CONFIG_QUIET = 'true';
  process.chdir(output);

  await import(pathToFileURL(join(output, 'api/index.js')).href);
  console.log(`API ESM check passed: imported api/index.js after transpiling ${visited.size} files.`);
} catch (error) {
  console.error(`API ESM check failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  process.chdir(root);
  await rm(output, { recursive: true, force: true });
}
