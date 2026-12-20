export interface Content {
  slug: string;
  title: string;
  topic: string;
  docAddress: string;
}

export interface PageStuff {
  title: string;
}

export type ContentPageRole = 'topic' | 'subject' | 'concept';

export interface ContentMeta {
  baseUrl: string;
  subTitle: string;
  title: string;
  description: string;
}
