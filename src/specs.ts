export type AcceptanceCriteria = {
  id: string;
  description: string;
  passed: boolean;
};

export type Spec = {
  id: string;
  title: string;
  acceptanceCriteria: AcceptanceCriteria[];
};

export type SpecCollection = {
  specs: Spec[];
};
