// Words that the four birthday cards share. Each card adds its own in birthday-<name>/words.js.
export const COMMON = {
  en: {
    occasion: 'birthday', // for the WhatsApp message: "... has sent you a birthday card."
    intro: (to, from) => `${to}, ${from} sent you a birthday card`,
    hello: 'Happy Birthday',
    sign: from => `From ${from}`,
    sound: 'Tap the screen to hear the music',
    lost: 'This link is missing a name. Please ask the sender for the full link.',
  },
  zh: {
    occasion: '生日', // ……送份生日賀卡畀你。
    intro: (to, from) => `${to}，${from}送份\u200b生日賀卡畀你`,
    hello: '生日快樂',
    sign: from => `${from} 敬賀`,
    sound: '撳一下畫面，就有音樂聽',
    lost: '呢條連結少咗個名，請問返送卡畀你嘅人攞完整連結。',
  },
};
export const words = own => ({ en: { ...COMMON.en, ...own.en }, zh: { ...COMMON.zh, ...own.zh } });
