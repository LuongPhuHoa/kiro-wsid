import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  chipGroup,
  el,
  kindNote,
  primaryButton,
  secondaryButton,
  statusNote,
  switchControl,
} from '../../src/main-flow/controls';

afterEach(() => {
  document.body.replaceChildren();
});

const press = (node: Element, key: string) =>
  node.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

function mountGroup(value?: 'a' | 'b' | 'c') {
  const onChange = vi.fn();
  const group = chipGroup<'a' | 'b' | 'c'>({
    name: 'demo',
    label: 'Demo',
    options: [
      { value: 'a', label: 'Alpha' },
      { value: 'b', label: 'Beta' },
      { value: 'c', label: 'Gamma' },
    ],
    value,
    onChange,
  });
  document.body.appendChild(group.element);
  const chip = (v: string) =>
    document.querySelector<HTMLElement>(`[data-testid="demo-chip-${v}"]`)!;
  return { group, onChange, chip };
}

describe('ChoiceChipGroup', () => {
  it('moves inside a row with the arrow keys and keeps one tab stop', () => {
    const { chip, onChange } = mountGroup('a');
    expect(chip('a').tabIndex).toBe(0);
    expect(chip('b').tabIndex).toBe(-1);
    press(chip('a'), 'ArrowRight');
    expect(document.activeElement).toBe(chip('b'));
    expect(chip('b').getAttribute('aria-checked')).toBe('true');
    expect(chip('b').tabIndex).toBe(0);
    expect(chip('a').tabIndex).toBe(-1);
    expect(onChange).toHaveBeenCalledWith('b');
    press(chip('b'), 'ArrowLeft');
    press(chip('a'), 'ArrowLeft');
    expect(document.activeElement).toBe(chip('c'));
    press(chip('c'), 'Home');
    expect(document.activeElement).toBe(chip('a'));
    press(chip('a'), 'End');
    expect(document.activeElement).toBe(chip('c'));
  });

  it('is a labelled radio group and the first chip is the tab stop when none is chosen', () => {
    const { chip, group } = mountGroup();
    const radiogroup = document.querySelector('[role="radiogroup"]')!;
    const label = document.getElementById(radiogroup.getAttribute('aria-labelledby')!)!;
    expect(label.textContent).toBe('Demo');
    expect(chip('a').tabIndex).toBe(0);
    expect(group.getValue()).toBeUndefined();
    expect(chip('a').getAttribute('aria-checked')).toBe('false');
  });

  it('shows a check mark on the chosen chip and reports a click once', () => {
    const { chip, onChange, group } = mountGroup();
    chip('c').click();
    chip('c').click();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(group.getValue()).toBe('c');
    expect(chip('c').getAttribute('aria-checked')).toBe('true');
    expect(chip('c').querySelector('.chip-mark')?.textContent).toBe('\u2713');
    group.setValue('a');
    expect(chip('a').getAttribute('aria-checked')).toBe('true');
    expect(chip('c').getAttribute('aria-checked')).toBe('false');
  });
});

describe('buttons', () => {
  it('keeps a quiet button focusable with its reason, and still reports the press', () => {
    const onPress = vi.fn();
    const button = primaryButton({
      label: 'Show me one thing',
      testid: 'b',
      onPress,
      quiet: true,
      quietReason: 'Choose a time first',
    });
    document.body.appendChild(button.element);
    button.element.focus();
    expect(document.activeElement).toBe(button.element);
    expect(button.element.hasAttribute('disabled')).toBe(false);
    expect(button.element.getAttribute('aria-disabled')).toBe('true');
    expect(button.element.getAttribute('aria-label')).toBe(
      'Show me one thing. Choose a time first',
    );
    button.element.click();
    expect(onPress).toHaveBeenCalledTimes(1);
    button.setQuiet(false);
    expect(button.element.hasAttribute('aria-disabled')).toBe(false);
    expect(button.element.hasAttribute('aria-label')).toBe(false);
  });

  it('ignores a second press while the first is still being answered', async () => {
    let finish: () => void = () => undefined;
    const onPress = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    const button = secondaryButton({ label: 'Go', testid: 'go', onPress });
    document.body.appendChild(button.element);
    button.element.click();
    button.element.click();
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(button.element.getAttribute('aria-busy')).toBe('true');
    finish();
    await Promise.resolve();
    await Promise.resolve();
    expect(button.element.hasAttribute('aria-busy')).toBe(false);
    button.element.click();
    expect(onPress).toHaveBeenCalledTimes(2);
  });

  it('frees the button when the handler throws or the promise is rejected', async () => {
    const button = primaryButton({
      label: 'Boom',
      testid: 'boom',
      onPress: () => Promise.reject(new Error('x')),
    });
    document.body.appendChild(button.element);
    button.element.click();
    await new Promise((r) => setTimeout(r, 0));
    expect(button.element.hasAttribute('aria-busy')).toBe(false);
    button.setLabel('Again');
    expect(button.element.textContent).toBe('Again');
    button.setBusy(true);
    expect(button.element.classList.contains('is-busy')).toBe(true);
  });
});

describe('SwitchControl, notes and text', () => {
  it('toggles with a press and reports the new value', () => {
    const onChange = vi.fn();
    const control = switchControl({ label: 'Quick Reset', testid: 'sw', on: true, onChange });
    document.body.appendChild(control.element);
    expect(control.element.getAttribute('role')).toBe('switch');
    expect(control.element.getAttribute('aria-checked')).toBe('true');
    control.element.click();
    expect(control.element.getAttribute('aria-checked')).toBe('false');
    expect(onChange).toHaveBeenCalledWith(false);
    control.setOn(true);
    expect(control.element.getAttribute('aria-checked')).toBe('true');
  });

  it('builds a kind note with an action and a plain status note', () => {
    const onPress = vi.fn();
    const note = kindNote({
      text: 'Nothing fits.',
      testid: 'kn',
      action: { label: 'Change context', testid: 'cc', onPress },
    });
    document.body.append(note, statusNote('Could not save.', 'sn'));
    expect(note.textContent).toContain('Nothing fits.');
    note.querySelector<HTMLElement>('[data-testid="cc"]')!.click();
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(document.querySelector('[data-testid="sn"]')?.textContent).toBe('Could not save.');
  });

  it('shows a name with angle brackets as text, never as markup', () => {
    const hostile = '<img src=x onerror="window.pwned=1"><b>bold</b>';
    const node = el('h1', { title: hostile }, hostile);
    document.body.appendChild(node);
    expect(node.textContent).toBe(hostile);
    expect(node.querySelector('img')).toBeNull();
    expect(node.querySelector('b')).toBeNull();
    expect(node.getAttribute('title')).toBe(hostile);
    const chip = chipGroup({
      name: 'x',
      label: hostile,
      options: [{ value: 'one', label: hostile }],
      onChange: () => undefined,
    });
    document.body.appendChild(chip.element);
    expect(document.querySelector('img')).toBeNull();
  });
});
