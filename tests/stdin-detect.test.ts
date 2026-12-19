import { describe, expect, it } from 'vitest';
import { detectStdinRequirement, isLikelyStdinError } from '@/lib/stdin-detect';

describe('stdin-detect', () => {
  it('detects input calls across all 9 backend languages', () => {
    expect(detectStdinRequirement('python', 'x = input("Name: ")').needsInput).toBe(true);
    expect(detectStdinRequirement('python', 'import sys\ndata = sys.stdin.read()').needsInput).toBe(true);
    expect(detectStdinRequirement('java', 'Scanner sc = new Scanner(System.in);').needsInput).toBe(true);
    expect(detectStdinRequirement('cpp', '#include <iostream>\nint x; std::cin >> x;').needsInput).toBe(true);
    expect(detectStdinRequirement('c', 'int x; scanf("%d", &x);').needsInput).toBe(true);
    expect(detectStdinRequirement('go', 'var x int\nfmt.Scan(&x)').needsInput).toBe(true);
    expect(detectStdinRequirement('rust', 'io::stdin().read_line(&mut buf).unwrap();').needsInput).toBe(true);
    expect(detectStdinRequirement('php', '$name = readline("Name: ");').needsInput).toBe(true);
    expect(detectStdinRequirement('nodejs', 'const data = fs.readFileSync(0, "utf8");').needsInput).toBe(true);
    expect(detectStdinRequirement('typescript', 'process.stdin.on("data", () => {});').needsInput).toBe(true);
  });

  it('ignores plain output code and commented-out input calls', () => {
    expect(detectStdinRequirement('python', 'print("Hello World")').needsInput).toBe(false);
    expect(detectStdinRequirement('python', '# name = input("Name: ")\nprint("hi")').needsInput).toBe(false);
    expect(detectStdinRequirement('cpp', '// std::cin >> x;\nstd::cout << "hi";').needsInput).toBe(false);
    expect(detectStdinRequirement('c', '/* scanf("%d", &x); */\nprintf("ok");').needsInput).toBe(false);
    expect(detectStdinRequirement('java', 'System.out.println("ok");').needsInput).toBe(false);
  });

  it('extracts sequential Python prompts and falls back on loops', () => {
    const seq = detectStdinRequirement(
      'python',
      'nama = input("Nama: ")\numur = input(\'Umur: \')\nprint(nama, umur)'
    );
    expect(seq.needsInput).toBe(true);
    expect(seq.hasLoop).toBe(false);
    expect(seq.prompts).toEqual(['Nama: ', 'Umur: ']);

    const looped = detectStdinRequirement(
      'python',
      'for i in range(3):\n    val = input("Val: ")\n    print(val)'
    );
    expect(looped.needsInput).toBe(true);
    expect(looped.hasLoop).toBe(true);
    expect(looped.prompts).toEqual([]);
  });

  it('identifies likely EOF/missing stdin runtime errors', () => {
    expect(isLikelyStdinError('EOFError: EOF when reading a line')).toBe(true);
    expect(isLikelyStdinError('java.util.NoSuchElementException')).toBe(true);
    expect(isLikelyStdinError('SyntaxError: invalid syntax')).toBe(false);
    expect(isLikelyStdinError('')).toBe(false);
  });
});
