// The words of this card. The creation page reads them too, for its picture and its WhatsApp message.

export const TXT = {
  en: {
    occasion: 'Chinese New Year', // for the WhatsApp message: "... has sent you a Chinese New Year card."
    intro: (to, from) => `${to}, ${from} sent you a Chinese New Year card`,
    tap: 'Wake the sheep',
    nian: ['The Nian has your name!', 'Tap the glowing sheep'],
    wool: ['Stroke the wool off', 'with your finger'],
    hello: 'Happy Year of the Sheep',
    msg: 'Wishing you good health, happiness and good fortune all year long.',
    sign: from => `From ${from}`,
    hint: 'Tap the sheep, lanterns, flowers and sky',
    bless: [['福', 'Good fortune'], ['喜', 'Happiness'], ['旺', 'Going strong'], ['財', 'Wealth'], ['春', 'Fresh start'], ['樂', 'Joy'], ['吉', 'Good luck'], ['祥', 'Blessings']], // on the lanterns
    lost: 'This link is missing a name. Please ask the sender for the full link.',
  },
  zh: {
    occasion: '農曆新年', // ……送份農曆新年賀卡畀你。
    intro: (to, from) => `${to}，${from}送份\u200b農曆新年賀卡畀你`,
    tap: '撳醒隻羊',
    nian: ['年獸咬住咗你個名！', '撳發光嘅羊，趕走佢'],
    wool: ['用手指', '掃走隻羊啲羊毛'],
    hello: '三羊啓泰', // 啓, not 啟: the brush font (card-brush-2.woff2) has only this form, and the owner accepted it
    msg: '祝你羊年喜氣洋洋，身體健康，事事順利。',
    sign: from => `${from} 敬賀`,
    hint: '撳吓啲羊、燈籠、花，再撳吓個天',
    bless: [['福', '福星高照'], ['喜', '喜氣洋洋'], ['旺', '人旺財旺'], ['財', '財源廣進'], ['春', '春風得意'], ['樂', '樂也融融'], ['吉', '大吉大利'], ['祥', '吉祥如意']],
    lost: '呢條連結少咗個名，請問返送卡畀你嘅人攞完整連結。',
  },
};
