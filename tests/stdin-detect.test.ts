import { describe, expect, it } from 'vitest';
import {
  buildTerminalTranscript,
  detectStdinRequirement,
  isLikelyStdinError,
} from '@/lib/stdin-detect';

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

  it('extracts inline prompts across languages and handles bare input', () => {
    const py = detectStdinRequirement(
      'python',
      'nama = input("Masukkan nama: ")\numur = input(\'Umur: \')\nprint(nama, umur)'
    );
    expect(py.prompts).toEqual(['Masukkan nama: ', 'Umur: ']);

    const cpp = detectStdinRequirement(
      'cpp',
      'std::cout << "Nama: ";\nstd::cin >> nama;'
    );
    expect(cpp.prompts).toEqual(['Nama: ']);

    const bareCpp = detectStdinRequirement('cpp', 'int x;\ncin >> x;');
    expect(bareCpp.needsInput).toBe(true);
    expect(bareCpp.prompts).toEqual(['']);

    const java = detectStdinRequirement(
      'java',
      'Scanner sc = new Scanner(System.in);\nSystem.out.print("Nama: ");\nString s = sc.nextLine();'
    );
    expect(java.prompts).toEqual(['Nama: ']);

    const c = detectStdinRequirement('c', 'printf("Nilai: ");\nscanf("%d", &x);');
    expect(c.prompts).toEqual(['Nilai: ']);

    const go = detectStdinRequirement('go', 'fmt.Print("Nama: ")\nfmt.Scan(&s)');
    expect(go.prompts).toEqual(['Nama: ']);

    const rust = detectStdinRequirement(
      'rust',
      'print!("Nama: ");\nio::stdin().read_line(&mut s).unwrap();'
    );
    expect(rust.prompts).toEqual(['Nama: ']);

    const looped = detectStdinRequirement(
      'python',
      'for i in range(3):\n    val = input("Val: ")\n    print(val)'
    );
    expect(looped.needsInput).toBe(true);
    expect(looped.hasLoop).toBe(true);
    expect(looped.prompts).toEqual([]);
  });

  it('interleaves user input entries directly next to stdout prompts', () => {
    const pySegments = buildTerminalTranscript(
      [
        { prompt: 'Masukkan nama: ', answer: 'Budi' },
        { prompt: 'Umur: ', answer: '20' },
      ],
      'Masukkan nama: Umur: Halo Budi, umur 20\n'
    );
    expect(pySegments.map((s) => s.text).join('')).toBe(
      'Masukkan nama: Budi\nUmur: 20\nHalo Budi, umur 20\n'
    );

    const prefixed = buildTerminalTranscript(
      [{ prompt: 'Name: ', answer: 'Budi' }],
      'Welcome!\nName: Hello Budi\n'
    );
    expect(prefixed.map((s) => s.text).join('')).toBe('Welcome!\nName: Budi\nHello Budi\n');

    const bare = buildTerminalTranscript([{ prompt: '', answer: '5' }], '10\n');
    expect(bare.map((s) => s.text).join('')).toBe('5\n10\n');
  });

  it('identifies likely EOF/missing stdin runtime errors', () => {
    expect(isLikelyStdinError('EOFError: EOF when reading a line')).toBe(true);
    expect(isLikelyStdinError('java.util.NoSuchElementException')).toBe(true);
    expect(isLikelyStdinError('SyntaxError: invalid syntax')).toBe(false);
    expect(isLikelyStdinError('')).toBe(false);
  });
});
