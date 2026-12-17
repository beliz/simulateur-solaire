import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
export const dataDir=resolve(process.env.DATA_DIR||fileURLToPath(new URL('../.data/',import.meta.url)));
