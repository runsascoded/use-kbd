import { test, expect } from '@playwright/test'
import { formatBinding, parseHotkeyString, parseKeySeq } from 'use-kbd'

const none = { ctrl: false, alt: false, shift: false, meta: false }

/** Binding strings join modifiers with `+`, so the `+` key itself needs care. */
test.describe('parsing bindings of the `+` key', () => {
  test('`+` alone is the plus key', () => {
    expect(parseHotkeyString('+')).toEqual([{ key: '+', modifiers: none }])
    expect(parseKeySeq('+')).toEqual([{ type: 'key', key: '+', modifiers: none }])
  })

  test('a trailing `+` after a modifier is the plus key', () => {
    expect(parseHotkeyString('ctrl++')).toEqual([{ key: '+', modifiers: { ...none, ctrl: true } }])
    expect(parseKeySeq('meta++')).toEqual([{ type: 'key', key: '+', modifiers: { ...none, meta: true } }])
  })

  test('`+` in a sequence, and other bindings, parse as before', () => {
    expect(parseHotkeyString('g +')).toEqual([{ key: 'g', modifiers: none }, { key: '+', modifiers: none }])
    expect(parseHotkeyString('ctrl+k')).toEqual([{ key: 'k', modifiers: { ...none, ctrl: true } }])
    expect(formatBinding('+')).toEqual('+')
  })
})
