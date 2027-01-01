// The words of this card. The creation page reads them too, for its picture and its WhatsApp message.

export const YEAR = '2027';

export const TXT = {
  en: {
    intro: (to, from) => `${to}, ${from} left you a New Year surprise`,
    tap: 'Tap the star',
    hello: 'Happy New Year',
    msg: `May ${YEAR} bring you good health, peace, and plenty to laugh about.`,
    sign: from => `From ${from}`,
    hint: 'Ring the baubles, tap the sky',
    lost: 'This link is missing a name. Please ask the sender for the full link.',
    send: (to, from, url) => `${to}, here's a little New Year surprise from ${from}. Tap the star, sound on!\n${url}`,
  },
  zh: {
    intro: (to, from) => `${to}，${from}有份新年驚喜送畀你`,
    tap: '掂一掂粒星',
    hello: '新年快樂',
    msg: `願你${YEAR}年身體健康，順順利利，日日笑口常開。`,
    sign: from => `${from} 敬賀`,
    hint: '撳吓啲波波，再撳吓個天',
    lost: '呢條連結少咗個名，請問返送卡畀你嘅人攞完整連結。',
    send: (to, from, url) => `${to}，${from}送份新年驚喜畀你。掂一掂粒星，記得開聲！\n${url}`,
  },
};
