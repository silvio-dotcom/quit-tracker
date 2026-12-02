#!/usr/bin/env node
import { defaultState } from '../js/constants.js';
import { buildShareCardRenderData, SHARE_CARD_W, SHARE_CARD_H } from '../js/share-card.js';
import { TIME_ACHIEVEMENTS } from '../js/achievements-catalog.js';

const MS_D = 24 * 60 * 60 * 1000;
const state = {
  ...defaultState(),
  profile: {
    ...defaultState().profile,
    quitDate: new Date(Date.now() - 30 * MS_D).toISOString(),
  },
};
const now = Date.now();
const progress = buildShareCardRenderData(state, now, 'progress');
if (!progress.daysSmokeFree) throw new Error('days');
if (SHARE_CARD_W !== 1080 || SHARE_CARD_H !== 1350) throw new Error('card size');
const badge = buildShareCardRenderData(state, now, 'badge', { achievement: TIME_ACHIEVEMENTS[2] });
if (!badge.headline) throw new Error('badge headline');
const rank = buildShareCardRenderData(state, now, 'rank');
if (!rank.rankName) throw new Error('rank');
console.log('share card data OK');