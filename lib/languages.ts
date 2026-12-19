import type { BackendLanguage } from './types';

export interface BackendLanguageSpec {
  id: BackendLanguage;
  label: string;
  shortLabel: string;
  extension: string;
  filename: string;
  runtimeLabel: string;
  judge0Id: number;
  accent: string;
  supportsPrettier: boolean;
  starterCode: string;
}

export const BACKEND_LANGUAGES: readonly BackendLanguageSpec[] = [
  {
    id: 'python',
    label: 'Python',
    shortLabel: 'PY',
    extension: 'py',
    filename: 'main.py',
    runtimeLabel: 'Python 3.13',
    judge0Id: 109,
    accent: '#3776AB',
    supportsPrettier: false,
    starterCode: `def fibonacci(n: int) -> list[int]:
    seq = [0, 1]
    while len(seq) < n:
        seq.append(seq[-1] + seq[-2])
    return seq[:n]

name = "CodeMan"
print(f"Hello from {name}!")
print("Fibonacci(8):", fibonacci(8))
`,
  },
  {
    id: 'java',
    label: 'Java',
    shortLabel: 'JAVA',
    extension: 'java',
    filename: 'Main.java',
    runtimeLabel: 'Java 17',
    judge0Id: 91,
    accent: '#E76F00',
    supportsPrettier: false,
    starterCode: `import java.util.Arrays;

public class Main {
    public static void main(String[] args) {
        String name = "CodeMan";
        int[] values = {1, 2, 3, 4, 5};
        int sum = Arrays.stream(values).sum();

        System.out.println("Hello from " + name + "!");
        System.out.println("Sum: " + sum);
    }
}
`,
  },
  {
    id: 'cpp',
    label: 'C++',
    shortLabel: 'C++',
    extension: 'cpp',
    filename: 'main.cpp',
    runtimeLabel: 'C++ (GCC 14)',
    judge0Id: 105,
    accent: '#00599C',
    supportsPrettier: false,
    starterCode: `#include <iostream>
#include <vector>

int main() {
    std::vector<int> nums = {2, 4, 6, 8, 10};
    int total = 0;
    for (int n : nums) {
        total += n;
    }

    std::cout << "Hello from CodeMan!" << std::endl;
    std::cout << "Total: " << total << std::endl;
    return 0;
}
`,
  },
  {
    id: 'c',
    label: 'C',
    shortLabel: 'C',
    extension: 'c',
    filename: 'main.c',
    runtimeLabel: 'C (GCC 14)',
    judge0Id: 103,
    accent: '#5C6BC0',
    supportsPrettier: false,
    starterCode: `#include <stdio.h>

int main(void) {
    int values[] = {1, 2, 3, 4, 5};
    int sum = 0;
    for (int i = 0; i < 5; i++) {
        sum += values[i];
    }

    printf("Hello from CodeMan!\\n");
    printf("Sum: %d\\n", sum);
    return 0;
}
`,
  },
  {
    id: 'go',
    label: 'Go',
    shortLabel: 'GO',
    extension: 'go',
    filename: 'main.go',
    runtimeLabel: 'Go 1.23',
    judge0Id: 107,
    accent: '#00ADD8',
    supportsPrettier: false,
    starterCode: `package main

import "fmt"

func main() {
	name := "CodeMan"
	nums := []int{3, 6, 9, 12}
	sum := 0
	for _, n := range nums {
		sum += n
	}

	fmt.Printf("Hello from %s!\\n", name)
	fmt.Printf("Sum: %d\\n", sum)
}
`,
  },
  {
    id: 'rust',
    label: 'Rust',
    shortLabel: 'RS',
    extension: 'rs',
    filename: 'main.rs',
    runtimeLabel: 'Rust 1.85',
    judge0Id: 108,
    accent: '#DE542C',
    supportsPrettier: false,
    starterCode: `fn main() {
    let nums = [1, 2, 3, 4, 5];
    let sum: i32 = nums.iter().sum();

    println!("Hello from CodeMan!");
    println!("Sum: {}", sum);
}
`,
  },
  {
    id: 'php',
    label: 'PHP',
    shortLabel: 'PHP',
    extension: 'php',
    filename: 'main.php',
    runtimeLabel: 'PHP 8.3',
    judge0Id: 98,
    accent: '#777BB4',
    supportsPrettier: false,
    starterCode: `<?php

$name = "CodeMan";
$values = [10, 20, 30];
$sum = array_sum($values);

echo "Hello from {$name}!\\n";
echo "Sum: {$sum}\\n";
`,
  },
  {
    id: 'nodejs',
    label: 'Node.js',
    shortLabel: 'JS',
    extension: 'js',
    filename: 'index.js',
    runtimeLabel: 'Node.js 22',
    judge0Id: 102,
    accent: '#5FA04E',
    supportsPrettier: true,
    starterCode: `const name = 'CodeMan';
const values = [1, 2, 3, 4, 5];
const sum = values.reduce((acc, n) => acc + n, 0);

console.log(\`Hello from \${name}!\`);
console.log('Sum:', sum);
`,
  },
  {
    id: 'typescript',
    label: 'TypeScript',
    shortLabel: 'TS',
    extension: 'ts',
    filename: 'index.ts',
    runtimeLabel: 'TypeScript 5.6',
    judge0Id: 101,
    accent: '#3178C6',
    supportsPrettier: true,
    starterCode: `interface Summary {
  name: string;
  sum: number;
}

const values: number[] = [2, 4, 6, 8];
const summary: Summary = {
  name: 'CodeMan',
  sum: values.reduce((acc, n) => acc + n, 0),
};

console.log(\`Hello from \${summary.name}!\`);
console.log('Sum:', summary.sum);
`,
  },
];

const BACKEND_LANGUAGE_MAP = new Map<BackendLanguage, BackendLanguageSpec>(
  BACKEND_LANGUAGES.map((spec) => [spec.id, spec])
);

export function isBackendLanguage(value: unknown): value is BackendLanguage {
  return typeof value === 'string' && BACKEND_LANGUAGE_MAP.has(value as BackendLanguage);
}

export function getBackendLanguage(language: BackendLanguage): BackendLanguageSpec {
  const spec = BACKEND_LANGUAGE_MAP.get(language);
  if (!spec) {
    throw new Error(`Unsupported backend language: ${language}`);
  }
  return spec;
}

export function getBackendLanguageByExtension(ext: string): BackendLanguageSpec | null {
  return BACKEND_LANGUAGES.find((spec) => spec.extension === ext) ?? null;
}
