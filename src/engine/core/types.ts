export type ModuleId =
  | 'ngram'
  | 'longest-matching'
  | 'hmm-bigram'
  | 'cyk'
  | 'formal-grammar';

export type ModuleStatus = 'active' | 'coming_soon';

export interface PhaseThemeSwatch {
  label: string;
  primary: string;
  accent: string;
  canvas: string;
}

export interface AlgorithmModuleMeta {
  id: ModuleId;
  phase: number;
  code: string;
  chapter: string;
  name: string;
  shortName: string;
  subtitle: string;
  description: string;
  icon: string;
  status: ModuleStatus;
  theme: PhaseThemeSwatch;
}

export type StepStatus = 'normal' | 'highlight' | 'zero' | 'warning';

export interface ExecutionStep<TDetail = unknown> {
  index: number;
  title: string;
  formulaLatex: string;
  explanation: string;
  status: StepStatus;
  detail: TDetail;
}

export interface PresetDefinition<TInput> {
  id: string;
  label: string;
  sourceNote: string;
  description: string;
  input: TInput;
}
