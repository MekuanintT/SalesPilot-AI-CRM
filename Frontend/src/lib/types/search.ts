export type SearchResultType = 'company' | 'contact' | 'customer' | 'lead' | 'deal';

export interface SearchResult {
  type: SearchResultType;
  id: string;
  title: string;
  subtitle?: string;
  href: string;
}
