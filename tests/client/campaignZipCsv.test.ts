/**
 * Frontend unit tests for source/public/client/zipCsv.js (CampaignZip).
 * Covers CSV serialization/escaping, CSV parsing (quotes, CRLF/LF, BOM),
 * STORE ZIP generation & round-trip reading, DEFLATE ZIP reading, and error handling.
 */
import { describe, expect, it } from 'vitest';
import { loadZipCsv } from './campaignTestLoader';

describe('CampaignZip CSV helpers', () => {
    const zip = loadZipCsv();

    it('serializes rows to CRLF CSV and escapes commas, quotes, and newlines', () => {
        const csv = zip.toCsv(
            ['id', 'name', 'notes'],
            [
                { id: 1, name: 'Sol, Prime', notes: 'Line 1\nLine "2"' },
                { id: 2, name: null, notes: undefined },
            ]
        );
        expect(csv).toBe(
            'id,name,notes\r\n' +
            '1,"Sol, Prime","Line 1\nLine ""2"""\r\n' +
            '2,,\r\n'
        );
    });

    it('round-trips complex CSV data through toCsv -> parseCsv', () => {
        const headers = ['id', 'name', 'owner_race', 'resources'];
        const rows = [
            { id: '1', name: 'Epsilon "III"', owner_race: 'Earth Alliance', resources: '9' },
            { id: '2', name: 'Vega, Outpost', owner_race: '', resources: '4' },
        ];
        const csv = zip.toCsv(headers, rows);
        expect(zip.parseCsv(csv)).toEqual(rows);
    });

    it('strips UTF-8 BOM, handles LF line endings, and ignores blank lines', () => {
        const raw = '\uFEFFid,name\n1,Alpha\n\n2,Beta\n';
        expect(zip.parseCsv(raw)).toEqual([
            { id: '1', name: 'Alpha' },
            { id: '2', name: 'Beta' },
        ]);
    });

    it('fills missing trailing cells with empty string and returns [] on empty input', () => {
        expect(zip.parseCsv('')).toEqual([]);
        expect(zip.parseCsv('a,b,c\n1,2')).toEqual([{ a: '1', b: '2', c: '' }]);
    });
});

describe('CampaignZip ZIP writer & reader', () => {
    const zip = loadZipCsv();

    it('builds a valid STORE ZIP blob and reads all UTF-8 and binary entries back', async () => {
        const systemsCsv = zip.toCsv(['id', 'name'], [{ id: 1, name: 'Sol — Prime' }]);
        const gatesCsv = zip.toCsv(['from', 'to'], [{ from: 1, to: 2 }]);
        const emptyFile = new Uint8Array(0);

        const blob = zip.buildZipBlob([
            { name: 'systems.csv', content: systemsCsv },
            { name: 'jump_gates.csv', content: gatesCsv },
            { name: 'empty.txt', content: emptyFile },
        ]);

        expect(blob.type).toBe('application/zip');
        const buf = await blob.arrayBuffer();
        const files = await zip.readZipFile(buf);

        expect(Object.keys(files).sort()).toEqual(['empty.txt', 'jump_gates.csv', 'systems.csv']);
        expect(files['systems.csv']).toBe(systemsCsv);
        expect(files['jump_gates.csv']).toBe(gatesCsv);
        expect(files['empty.txt']).toBe('');
    });

    it('throws a clear error on invalid ZIP data (missing EOCD)', async () => {
        const bogus = new Uint8Array([0, 1, 2, 3, 4, 5]).buffer;
        await expect(zip.readZipFile(bogus)).rejects.toThrow(/Invalid ZIP file/i);
    });

    it('skips directory entries, decompresses DEFLATE (method 8), and rejects unsupported methods', async () => {
        // 1. Directory entry + file entry
        const blob = zip.buildZipBlob([
            { name: 'folder/', content: '' },
            { name: 'folder/data.csv', content: 'k,v\r\n1,ok\r\n' },
        ]);
        const dirFiles = await zip.readZipFile(await blob.arrayBuffer());
        expect(Object.keys(dirFiles)).toEqual(['folder/data.csv']);
        expect(dirFiles['folder/data.csv']).toBe('k,v\r\n1,ok\r\n');

        // 2. Patch compression method from 0 -> 99 (unsupported) in both local & central directory headers
        const unsupportedBuf = await zip.buildZipBlob([{ name: 'x.txt', content: 'hello' }]).arrayBuffer();
        const uView = new DataView(unsupportedBuf);
        // Find central directory header signature 0x02014b50
        for (let i = 0; i < unsupportedBuf.byteLength - 4; i++) {
            if (uView.getUint32(i, true) === 0x02014b50) {
                uView.setUint16(i + 10, 99, true);
                break;
            }
        }
        await expect(zip.readZipFile(unsupportedBuf)).rejects.toThrow(/Unsupported ZIP compression method \(99\)/i);

        // 3. Build a real DEFLATE (method 8) entry if CompressionStream is available
        if (typeof CompressionStream !== 'undefined') {
            const payload = 'id,name\r\n1,Compressed Sol\r\n';
            const cs = new CompressionStream('deflate-raw');
            const compressed = new Uint8Array(await new Response(new Blob([payload]).stream().pipeThrough(cs)).arrayBuffer());
            const defBuf = await zip.buildZipBlob([{ name: 'def.csv', content: compressed }]).arrayBuffer();
            const dView = new DataView(defBuf);
            dView.setUint16(8, 8, true); // local header method = 8
            for (let i = 0; i < defBuf.byteLength - 4; i++) {
                if (dView.getUint32(i, true) === 0x02014b50) {
                    dView.setUint16(i + 10, 8, true); // central dir method = 8
                    break;
                }
            }
            const out = await zip.readZipFile(defBuf);
            expect(out['def.csv']).toBe(payload);
        }
    });
});
