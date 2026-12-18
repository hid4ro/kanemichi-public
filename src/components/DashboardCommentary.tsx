import React from 'react';

const PLAIN_COMMENTARY = [
  { threshold: 0.2, text: "素晴らしい！この調子で貯金を増やしていこう！" },
  { threshold: 0.5, text: "順調だね。計画的に使えているよ。" },
  { threshold: 0.8, text: "少し使いすぎかな？気をつけてね。" },
  { threshold: 1.0, text: "予算ギリギリだよ！無駄遣いは控えてね。" },
  { threshold: Infinity, text: "予算オーバーだよ！すぐに計画を見直して！" },
];

const ALT_COMMENTARY = [
  { threshold: 0.2, text: "今月はまだ余裕があります。 余裕があります。" },
  { threshold: 0.5, text: " 順調ですね。" },
  { threshold: 0.8, text: "予算が減ってきました。 支出を見直しましょう。" },
  { threshold: 1.0, text: "限界が近づいています。 気をつけてください。" },
  { threshold: Infinity, text: " 予算オーバーです。 早急に見直してください。" },
];

interface DashboardCommentaryProps {
  ratio: number;
  isPlainMode: boolean;
}

const DashboardCommentary: React.FC<DashboardCommentaryProps> = ({ ratio, isPlainMode }) => {
  const list = isPlainMode ? PLAIN_COMMENTARY : ALT_COMMENTARY;
  const comment = list.find(c => ratio <= c.threshold) || list[list.length - 1];
  
  return (
    <div className="flex flex-col gap-1">
      <p className={`text-[10px] font-bold ${'text-accent-secondary'}`}>
        {'アドバイス'}
      </p>
      <p className="text-sm font-bold text-primary leading-relaxed">
        {comment.text}
      </p>
    </div>
  );
};

export default DashboardCommentary;
