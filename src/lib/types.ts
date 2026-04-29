export enum Market {
  Bazaar = "bazaar",
  Myket = "myket",
}

export enum ReadinessState {
  Ready = "ready",
  Loading = "loading",
  Error = "error",
}

export enum SortMode {
  Relevance = "relevance",
  Rating = "rating",
  Installs = "installs",
  Size = "size",
}

export enum Language {
  En = "en",
  Fa = "fa",
}

export enum Abi {
  Arm64V8a = "arm64-v8a",
  ArmeabiV7a = "armeabi-v7a",
  Armeabi = "armeabi",
  X86 = "x86",
  X86_64 = "x86_64",
}

export interface Readiness {
  state: ReadinessState;
  message?: string;
}

export type MarketReadiness = Record<Market, Readiness>;

export interface MarketErrorDto {
  market: Market;
  message: string;
}

export interface MarketPrediction {
  market: Market;
  value: string;
}

export interface PredictionResponse {
  predictions: MarketPrediction[];
  errors: MarketErrorDto[];
}

export interface SearchResponse {
  results: AppSearchItem[];
  errors: MarketErrorDto[];
}

export interface AppSearchItem {
  market: Market;
  name: string;
  packageName: string;
  iconUrl: string;
  minimumSdkVersion: number | null;
  category: string;
  rating: number;
  price: number | null;
  installCount: number;
  hasAd: boolean | null;
  versionCode: number;
  fileSize: number | null;
  rank: number;
}

export interface ScreenshotInfo {
  fullSize: string;
  thumbnail: string;
}

export interface AppDetails {
  market: Market;
  name: string;
  packageName: string;
  homepageUrl: string | null;
  description: string;
  rating: number;
  reviewCount: number;
  price: number | null;
  author: string;
  category: string;
  installCount: number;
  iconUrl: string;
  screenshots: ScreenshotInfo[];
  hasAd: boolean | null;
  fileSize: number;
  versionCode: number;
  versionName: string;
  changeLog: string | null;
  lastUpdated: string;
  permissions: string[];
}

export interface DownloadProgress {
  packageName: string;
  artifact: string;
  downloaded: number;
  total: number;
}

export interface DownloadResult {
  outputDir: string;
  files: DownloadedFile[];
  size: number;
  installationSize: number | null;
}

export interface DownloadLinks {
  links: string[];
  size: number;
  installationSize: number | null;
}

export interface DownloadedFile {
  name: string;
  path: string;
  size: number;
}

export interface Settings {
  language: Language;
  downloadDir: string;
  abi: Abi;
  markets: Market[];
  sortMode: SortMode;
}
