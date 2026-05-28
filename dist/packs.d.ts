export interface PackManifest {
    id: string;
    name: string;
    description: string;
    language?: string;
    tags?: string[];
    recommended_model?: string;
    version?: string;
    author?: string;
}
export interface Pack {
    manifest: PackManifest;
    fieldManual: string;
    examples?: string;
    sourceDir: string;
}
export declare const USER_PACKS_DIR: string;
export declare const BUNDLED_PACKS_DIR: string;
export declare function listPacks(): Pack[];
export declare function getPack(id: string): Pack | null;
export declare function getActivePackId(): string | null;
export declare function setActivePack(id: string | null): void;
export declare function buildPackSystemAddendum(pack: Pack): string;
