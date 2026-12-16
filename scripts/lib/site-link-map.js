'use strict';

/** Phrases in article prose → core hub URLs (longest match wins in injector). */
const CORE_HUB_LINKS = [
  { phrases: ['m99 player guide', 'player guide'], href: '/m99-player-guide' },
  { phrases: ['m99 live casino', 'live dealer', 'live casino'], href: '/m99-live-casino' },
  { phrases: ['m99 slots', 'slot rtp', 'return to player', 'volatility'], href: '/m99-slots' },
  { phrases: ['welcome bonus', 'wagering requirement', 'm99 bonus', 'wagering requirements'], href: '/m99-bonuses' },
  { phrases: ['responsible gaming', 'self-exclusion', 'deposit limits', 'safer play'], href: '/responsible-gaming' },
  { phrases: ['withdrawal process', 'withdraw winnings', 'cash out', 'kyc verification'], href: '/m99-player-guide' },
];

/** Score blog posts for “related reading” on static hub pages. */
const CORE_PAGE_SIGNALS = {
  index: ['m99', 'casino', 'review', 'malaysia', 'philippines', 'deposit', 'withdrawal', 'bonus'],
  slots: ['slot', 'rtp', 'megaways', 'jackpot', 'volatility', 'pragmatic', 'free spin', 'reel'],
  live: ['live', 'baccarat', 'blackjack', 'roulette', 'dealer', 'sic bo', 'game show'],
  bonuses: ['bonus', 'wagering', 'cashback', 'promo', 'vip', 'rebate', 'free credit'],
  guide: ['register', 'deposit', 'withdraw', 'login', 'kyc', 'account', 'apk', 'mobile app'],
  rg: ['responsible', 'limit', 'self-exclusion', 'problem gambling', 'helpline', 'addiction'],
  responsible: ['responsible', 'limit', 'self-exclusion', 'problem gambling', 'helpline'],
  contact: ['contact', 'editorial', 'about'],
  about: ['about', 'editorial', 'review', 'trust'],
  privacy: ['privacy', 'data', 'cookie'],
};

const DATA_PAGE_TO_SIGNAL = {
  index: 'index',
  slots: 'slots',
  live: 'live',
  bonuses: 'bonuses',
  guide: 'guide',
  rg: 'rg',
  blog: 'index',
};

module.exports = {
  CORE_HUB_LINKS,
  CORE_PAGE_SIGNALS,
  DATA_PAGE_TO_SIGNAL,
};