// The words of this card. The creation page reads them too, for its picture and its WhatsApp message.

export const YEAR = '2027';

export const TXT = {
  en: {
    occasion: 'New Year', // for the WhatsApp message: "... has sent you a New Year card."
    intro: (to, from) => `${to}, ${from} sent you a New Year card`,
    tap: 'Tap the star',
    hello: 'Happy New Year',
    msg: `May ${YEAR} bring you good health, peace, and plenty to laugh about.`,
    sign: from => `From ${from}`,
    hint: 'Ring the baubles, tap the sky',
    lost: 'This link is missing a name. Please ask the sender for the full link.',
  },
  zh: {
    occasion: '新年', // ……送份新年賀卡畀你。
    intro: (to, from) => `${to}，${from}送份新年賀卡畀你`,
    tap: '掂一掂粒星',
    hello: '新年快樂',
    msg: `願你${YEAR}年身體健康，順順利利，日日笑口常開。`,
    sign: from => `${from} 敬賀`,
    hint: '撳吓啲波波，再撳吓個天',
    lost: '呢條連結少咗個名，請問返送卡畀你嘅人攞完整連結。',
  },
};
