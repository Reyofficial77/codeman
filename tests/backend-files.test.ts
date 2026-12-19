import { describe, expect, it } from 'vitest';
import {
  addBackendFile,
  addBackendFolder,
  buildFileTree,
  deleteBackendFile,
  deleteBackendFolder,
  generateUniqueFilePath,
  hydrateBackendWorkspace,
  inferBackendLanguageFromPath,
  normalizeRelativePath,
  renameBackendFile,
  renameBackendFolder,
} from '@/lib/backend-files';

describe('backend-files', () => {
  it('normalizes valid relative paths and rejects invalid ones', () => {
    expect(normalizeRelativePath('src\\utils\\helper.py')).toBe('src/utils/helper.py');
    expect(normalizeRelativePath('/main.py/')).toBe('main.py');
    expect(normalizeRelativePath('../secret.py')).toBeNull();
    expect(normalizeRelativePath('a/./b.py')).toBeNull();
    expect(normalizeRelativePath('   ')).toBeNull();
    expect(normalizeRelativePath('bad<name>.py')).toBeNull();
    expect(normalizeRelativePath('a/b/c/d/e/f/g/h/i.py')).toBeNull();
  });

  it('infers backend language from file extensions', () => {
    expect(inferBackendLanguageFromPath('app.py', 'nodejs')).toBe('python');
    expect(inferBackendLanguageFromPath('Main.java', 'python')).toBe('java');
    expect(inferBackendLanguageFromPath('src/calc.cpp', 'python')).toBe('cpp');
    expect(inferBackendLanguageFromPath('main.c', 'python')).toBe('c');
    expect(inferBackendLanguageFromPath('cmd/server.go', 'python')).toBe('go');
    expect(inferBackendLanguageFromPath('lib.rs', 'python')).toBe('rust');
    expect(inferBackendLanguageFromPath('index.php', 'python')).toBe('php');
    expect(inferBackendLanguageFromPath('index.js', 'python')).toBe('nodejs');
    expect(inferBackendLanguageFromPath('types.ts', 'python')).toBe('typescript');
    expect(inferBackendLanguageFromPath('README', 'rust')).toBe('rust');
  });

  it('generates unique file paths avoiding case-insensitive collisions', () => {
    expect(generateUniqueFilePath('python', ['main.py'])).toBe('main2.py');
    expect(generateUniqueFilePath('python', ['MAIN.PY', 'main2.py'])).toBe('main3.py');
    expect(generateUniqueFilePath('java', ['src/Main.java'], 'src')).toBe('src/Main2.java');
  });

  it('hydrates single-file legacy pens and preserves multi-file workspaces', () => {
    const legacy = hydrateBackendWorkspace({ language: 'cpp', code: 'int main() {}' });
    expect(legacy.files).toHaveLength(1);
    expect(legacy.files[0]).toMatchObject({
      path: 'main.cpp',
      language: 'cpp',
      content: 'int main() {}',
    });
    expect(legacy.folders).toEqual([]);
  });

  it('supports adding, renaming, moving, deleting files and folders safely', () => {
    const start = hydrateBackendWorkspace({ language: 'python', code: 'print(1)' });

    const addedJava = addBackendFile(start, { language: 'java' });
    expect(addedJava.ok).toBe(true);
    if (!addedJava.ok || !addedJava.createdFile) return;
    expect(addedJava.createdFile.path).toBe('Main.java');
    expect(addedJava.createdFile.content).toBe('');

    const addedFolder = addBackendFolder(addedJava.data, 'src/utils');
    expect(addedFolder.ok).toBe(true);
    if (!addedFolder.ok) return;
    expect(addedFolder.data.folders).toEqual(['src', 'src/utils']);

    const movedFile = renameBackendFile(
      addedFolder.data,
      addedJava.createdFile.id,
      'src/utils/helper.go'
    );
    expect(movedFile.ok).toBe(true);
    if (!movedFile.ok) return;
    const moved = movedFile.data.files.find((f) => f.id === addedJava.createdFile!.id);
    expect(moved?.path).toBe('src/utils/helper.go');
    expect(moved?.language).toBe('go');

    const selfMove = renameBackendFolder(movedFile.data, 'src', 'src/nested');
    expect(selfMove.ok).toBe(false);

    const renamedFolder = renameBackendFolder(movedFile.data, 'src/utils', 'src/helpers');
    expect(renamedFolder.ok).toBe(true);
    if (!renamedFolder.ok) return;
    expect(renamedFolder.data.files.find((f) => f.id === addedJava.createdFile!.id)?.path).toBe(
      'src/helpers/helper.go'
    );

    const tree = buildFileTree(renamedFolder.data.files, renamedFolder.data.folders);
    expect(tree[0].type).toBe('folder');
    expect(tree[0].name).toBe('src');
    expect(tree[1].type).toBe('file');
    expect(tree[1].name).toBe('main.py');

    const deletedFolder = deleteBackendFolder(renamedFolder.data, 'src');
    expect(deletedFolder.ok).toBe(true);
    if (!deletedFolder.ok) return;
    expect(deletedFolder.data.files).toHaveLength(1);

    const deleteLast = deleteBackendFile(deletedFolder.data, deletedFolder.data.files[0].id);
    expect(deleteLast.ok).toBe(false);
  });
});
