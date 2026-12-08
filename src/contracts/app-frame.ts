// C4: how views mount into the app frame (provided by u4-main-flow).

export type FocusTarget = 'heading' | 'first-control' | { named: string };

export interface ViewMount {
  id: string;
  title: string;
  render: (root: HTMLElement) => void;
}

export interface AppFrame {
  mountView(view: ViewMount): void;
  setTopBarLink(link: { id: string; label: string }): void;
  moveFocus(target: FocusTarget): void;
  announce(text: string): void;
}

export const SHARED_CONTROLS = [
  'ChoiceChipGroup',
  'SwitchControl',
  'PrimaryButton',
  'SecondaryButton',
  'KindNote',
] as const;

export type SharedControlName = (typeof SHARED_CONTROLS)[number];
