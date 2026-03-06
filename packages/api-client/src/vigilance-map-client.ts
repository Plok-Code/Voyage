import {
  type VigilanceMapItemDto,
  type VigilanceMapResponseDto,
  vigilanceMapResponseSchema
} from "@pays/api-contracts";

import { HttpClient } from "./http-client";

export interface VigilanceMapClientOptions {
  baseUrl: string;
}

export class VigilanceMapClient {
  private readonly httpClient: HttpClient;

  constructor(options: VigilanceMapClientOptions) {
    this.httpClient = new HttpClient({ baseUrl: options.baseUrl });
  }

  async listCountries(lang: string): Promise<VigilanceMapItemDto[]> {
    const payload = await this.httpClient.get<VigilanceMapResponseDto>(
      `/api/v1/vigilance-map?lang=${encodeURIComponent(lang)}`
    );

    const parsedPayload = vigilanceMapResponseSchema.parse(payload);
    return parsedPayload.data;
  }
}
