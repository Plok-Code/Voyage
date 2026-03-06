export interface HttpClientOptions {
  baseUrl: string;
  defaultHeaders?: HeadersInit;
}

export class HttpClient {
  private readonly baseUrl: string;
  private readonly defaultHeaders: HeadersInit;

  constructor(options: HttpClientOptions) {
    this.baseUrl = options.baseUrl;
    this.defaultHeaders = options.defaultHeaders ?? {};
  }

  async get<T>(path: string, init?: RequestInit): Promise<T> {
    const url = new URL(path, this.baseUrl);
    const response = await fetch(url, {
      ...init,
      method: "GET",
      headers: {
        ...this.defaultHeaders,
        ...(init?.headers ?? {})
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} while fetching ${url.pathname}`);
    }

    return (await response.json()) as T;
  }
}
