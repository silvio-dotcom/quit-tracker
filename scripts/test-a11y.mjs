#!/usr/bin/env node
import { shouldReduceMotion, normalizeA11y } from '../js/a11y.js';
import { defaultState } from '../js/constants.js';

const forced = { ...defaultState(), a11y: normalizeA11y({ reduceMotion: true, largerText: true }) };
if (!shouldReduceMotion(forced)) throw new Error('reduce true');
const off = { ...defaultState(), a11y: normalizeA11y({ reduceMotion: false }) };
if (shouldReduceMotion(off)) throw new Error('reduce false');
const norm = normalizeA11y({ reduceMotion: null });
if (norm.reduceMotion !== null) throw new Error('system default');
console.log('a11y OK');