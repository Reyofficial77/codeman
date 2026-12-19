import { describe, expect, it } from 'vitest';
import { getCodeCompletions } from '@/lib/code-completions';

describe('code-completions', () => {
  it('suggests C++ keywords, headers, and std:: APIs', () => {
    const inRes = getCodeCompletions('cpp', 'in', 2, 0);
    const inLabels = inRes?.options.map((o) => o.label) ?? [];
    expect(inLabels).toContain('int');
    expect(inLabels).toContain('include');

    const incRes = getCodeCompletions('cpp', '#in', 3, 0);
    expect(incRes?.options.map((o) => o.label)).toContain('#include <iostream>');

    const stdRes = getCodeCompletions('cpp', 'std::c', 6, 0);
    const stdLabels = stdRes?.options.map((o) => o.label) ?? [];
    expect(stdLabels).toContain('std::cout');
    expect(stdLabels).toContain('std::cin');
    expect(stdRes?.from).toBe(0);

    const mainRes = getCodeCompletions('cpp', 'main', 4, 0);
    const mainItem = mainRes?.options.find((o) => o.label === 'main');
    expect(mainItem?.insertText).toContain('int main()');
  });

  it('suggests C keywords and headers', () => {
    const incRes = getCodeCompletions('c', '#in', 3, 0);
    expect(incRes?.options.map((o) => o.label)).toContain('#include <stdio.h>');

    const prRes = getCodeCompletions('c', 'pr', 2, 0);
    expect(prRes?.options.map((o) => o.label)).toContain('printf');
  });

  it('suggests Java dotted APIs and snippets', () => {
    const sysRes = getCodeCompletions('java', 'System.out.p', 12, 0);
    expect(sysRes?.options.map((o) => o.label)).toContain('System.out.println');
    expect(sysRes?.from).toBe(0);

    const soutRes = getCodeCompletions('java', 'sout', 4, 0);
    expect(soutRes?.options.find((o) => o.label === 'sout')?.insertText).toBe(
      'System.out.println();'
    );
  });

  it('suggests Go dotted stdlib completions', () => {
    const fmtRes = getCodeCompletions('go', 'fmt.P', 5, 0);
    expect(fmtRes?.options.map((o) => o.label)).toContain('fmt.Println');
    expect(fmtRes?.options.map((o) => o.label)).toContain('fmt.Printf');
  });

  it('suggests Rust macros and std paths', () => {
    const prRes = getCodeCompletions('rust', 'pr', 2, 0);
    expect(prRes?.options.map((o) => o.label)).toContain('println!');

    const ioRes = getCodeCompletions('rust', 'std::i', 6, 0);
    expect(ioRes?.options.map((o) => o.label)).toContain('std::io::stdin');
  });

  it('suggests PHP keywords and opening tag even on blank lines', () => {
    const ecRes = getCodeCompletions('php', 'ec', 2, 0);
    expect(ecRes?.options.map((o) => o.label)).toContain('echo');

    const tagRes = getCodeCompletions('php', '<?p', 3, 0);
    expect(tagRes?.options.map((o) => o.label)).toContain('<?php');
  });

  it('suggests JS, Node.js, and TypeScript completions', () => {
    const jsCon = getCodeCompletions('js', 'con', 3, 0);
    expect(jsCon?.options.map((o) => o.label)).toContain('const');
    expect(jsCon?.options.map((o) => o.label)).toContain('console.log');

    const nodeProc = getCodeCompletions('nodejs', 'proc', 4, 0);
    expect(nodeProc?.options.map((o) => o.label)).toContain('process.stdin');

    const tsInt = getCodeCompletions('typescript', 'int', 3, 0);
    expect(tsInt?.options.map((o) => o.label)).toContain('interface');
  });

  it('suggests Python snippet completions', () => {
    const mainRes = getCodeCompletions('python', 'ma', 2, 0);
    expect(mainRes?.options.map((o) => o.label)).toContain('main');
  });
});
