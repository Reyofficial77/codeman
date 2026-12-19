import type { EditorLanguage } from './types';

export interface CodeCompletionItem {
  label: string;
  detail: string;
  from: number;
  to: number;
  insertText: string;
  cursorOffset: number;
  boost: number;
  type: 'keyword' | 'type' | 'function' | 'snippet' | 'variable' | 'constant';
}

export interface CodeCompletionResult {
  from: number;
  filter: boolean;
  options: CodeCompletionItem[];
}

interface RawEntry {
  label: string;
  insert?: string;
  detail?: string;
  type: CodeCompletionItem['type'];
  boost?: number;
}

const CURSOR_MARKER = '__CM_CURSOR__';

function kw(label: string, boost = 10): RawEntry {
  return { label, type: 'keyword', detail: 'keyword', boost };
}

function ty(label: string, boost = 12): RawEntry {
  return { label, type: 'type', detail: 'type', boost };
}

function fn(label: string, insert?: string, detail = 'function', boost = 14): RawEntry {
  return { label, insert, detail, type: 'function', boost };
}

function cst(label: string, boost = 10): RawEntry {
  return { label, type: 'constant', detail: 'constant', boost };
}

function snip(label: string, insert: string, detail: string, boost = 20): RawEntry {
  return { label, insert, detail, type: 'snippet', boost };
}

const CPP_ENTRIES: readonly RawEntry[] = [
  // Keywords & types
  kw('auto'),
  kw('bool'),
  kw('break'),
  kw('case'),
  kw('catch'),
  kw('char'),
  kw('class'),
  kw('const'),
  kw('constexpr'),
  kw('continue'),
  kw('default'),
  kw('delete'),
  kw('do'),
  kw('double'),
  kw('else'),
  kw('enum'),
  cst('false'),
  kw('float'),
  kw('for'),
  kw('if'),
  kw('inline'),
  kw('int', 18),
  kw('long'),
  kw('long long', 14),
  kw('namespace'),
  kw('new'),
  cst('nullptr'),
  kw('override'),
  kw('private'),
  kw('protected'),
  kw('public'),
  kw('return'),
  kw('short'),
  kw('signed'),
  kw('sizeof'),
  ty('size_t'),
  kw('static'),
  kw('struct'),
  kw('switch'),
  kw('template'),
  kw('this'),
  kw('throw'),
  cst('true'),
  kw('try'),
  kw('typedef'),
  kw('typename'),
  kw('unsigned'),
  kw('using'),
  snip('using namespace std;', 'using namespace std;', 'namespace directive', 18),
  kw('virtual'),
  kw('void'),
  kw('while'),

  // Preprocessor
  snip('#include <iostream>', '#include <iostream>', 'standard I/O header', 22),
  snip('#include <vector>', '#include <vector>', 'vector header', 20),
  snip('#include <string>', '#include <string>', 'string header', 20),
  snip('#include <algorithm>', '#include <algorithm>', 'algorithm header', 19),
  snip('#include <cmath>', '#include <cmath>', 'math header', 18),
  snip('#include <map>', '#include <map>', 'map header', 18),
  snip('#include <unordered_map>', '#include <unordered_map>', 'unordered_map header', 18),
  snip('#include <set>', '#include <set>', 'set header', 18),
  snip('#include <queue>', '#include <queue>', 'queue header', 18),
  snip('#include <stack>', '#include <stack>', 'stack header', 18),
  snip('#include <sstream>', '#include <sstream>', 'sstream header', 17),
  snip('#include <iomanip>', '#include <iomanip>', 'iomanip header', 17),
  snip('#include <bits/stdc++.h>', '#include <bits/stdc++.h>', 'all GCC std headers', 16),
  kw('#define'),
  kw('#ifdef'),
  kw('#ifndef'),
  kw('#endif'),
  snip('#pragma once', '#pragma once', 'header guard', 16),

  // STL & I/O
  snip('std::cout', `std::cout << ${CURSOR_MARKER} << '\\n';`, 'print output', 20),
  snip('std::cin', `std::cin >> ${CURSOR_MARKER};`, 'read input', 20),
  snip('std::cerr', `std::cerr << ${CURSOR_MARKER} << '\\n';`, 'error output', 15),
  cst('std::endl'),
  ty('std::string', 16),
  ty('std::vector', 16),
  ty('std::map'),
  ty('std::unordered_map'),
  ty('std::set'),
  ty('std::pair'),
  ty('std::queue'),
  ty('std::stack'),
  ty('std::priority_queue'),
  fn('std::sort', `std::sort(${CURSOR_MARKER});`),
  fn('std::reverse', `std::reverse(${CURSOR_MARKER});`),
  fn('std::max', `std::max(${CURSOR_MARKER})`),
  fn('std::min', `std::min(${CURSOR_MARKER})`),
  fn('std::swap', `std::swap(${CURSOR_MARKER});`),
  fn('std::getline', `std::getline(std::cin, ${CURSOR_MARKER});`),
  fn('std::to_string', `std::to_string(${CURSOR_MARKER})`),
  fn('std::stoi', `std::stoi(${CURSOR_MARKER})`),
  fn('std::abs', `std::abs(${CURSOR_MARKER})`),
  fn('std::pow', `std::pow(${CURSOR_MARKER})`),
  fn('std::sqrt', `std::sqrt(${CURSOR_MARKER})`),
  snip('cout', `std::cout << ${CURSOR_MARKER} << '\\n';`, 'std::cout snippet', 18),
  snip('cin', `std::cin >> ${CURSOR_MARKER};`, 'std::cin snippet', 18),
  cst('endl'),
  ty('vector'),
  ty('string'),
  fn('getline', `getline(std::cin, ${CURSOR_MARKER});`),
  fn('printf', `printf("${CURSOR_MARKER}");`),
  fn('scanf', `scanf("${CURSOR_MARKER}");`),
  fn('push_back', `push_back(${CURSOR_MARKER})`),
  fn('emplace_back', `emplace_back(${CURSOR_MARKER})`),
  fn('pop_back', 'pop_back()'),
  fn('size', 'size()'),
  fn('empty', 'empty()'),
  fn('begin', 'begin()'),
  fn('end', 'end()'),

  // Snippets
  snip('include', `#include <${CURSOR_MARKER}>`, '#include <...>', 24),
  snip('main', `int main() {\n  ${CURSOR_MARKER}\n  return 0;\n}`, 'main function', 24),
  snip('for', `for (int i = 0; i < ${CURSOR_MARKER}; i++) {\n  \n}`, 'for loop', 18),
  snip('forr', `for (const auto& ${CURSOR_MARKER} : ) {\n  \n}`, 'range-based for', 17),
  snip('if', `if (${CURSOR_MARKER}) {\n  \n}`, 'if statement', 16),
  snip('while', `while (${CURSOR_MARKER}) {\n  \n}`, 'while loop', 16),
  snip('class', `class ${CURSOR_MARKER} {\npublic:\n  \n};`, 'class template', 16),
  snip('struct', `struct ${CURSOR_MARKER} {\n  \n};`, 'struct template', 16),
];

const C_ENTRIES: readonly RawEntry[] = [
  kw('auto'),
  kw('break'),
  kw('case'),
  kw('char'),
  kw('const'),
  kw('continue'),
  kw('default'),
  kw('do'),
  kw('double'),
  kw('else'),
  kw('enum'),
  kw('extern'),
  kw('float'),
  kw('for'),
  kw('goto'),
  kw('if'),
  kw('inline'),
  kw('int', 18),
  kw('long'),
  kw('register'),
  kw('return'),
  kw('short'),
  kw('signed'),
  kw('sizeof'),
  ty('size_t'),
  kw('static'),
  kw('struct'),
  kw('switch'),
  kw('typedef'),
  kw('union'),
  kw('unsigned'),
  kw('void'),
  kw('volatile'),
  kw('while'),
  cst('NULL'),
  cst('true'),
  cst('false'),
  ty('bool'),

  // Headers
  snip('#include <stdio.h>', '#include <stdio.h>', 'standard I/O header', 22),
  snip('#include <stdlib.h>', '#include <stdlib.h>', 'standard library header', 20),
  snip('#include <string.h>', '#include <string.h>', 'string header', 20),
  snip('#include <math.h>', '#include <math.h>', 'math header', 18),
  snip('#include <stdbool.h>', '#include <stdbool.h>', 'boolean header', 18),
  snip('#include <stdint.h>', '#include <stdint.h>', 'fixed-width integers', 18),
  snip('#include <ctype.h>', '#include <ctype.h>', 'char classification', 17),
  snip('#include <limits.h>', '#include <limits.h>', 'numeric limits', 17),
  kw('#define'),
  kw('#ifdef'),
  kw('#ifndef'),
  kw('#endif'),

  // Stdlib
  fn('printf', `printf("${CURSOR_MARKER}\\n");`, 'formatted print', 20),
  fn('scanf', `scanf("${CURSOR_MARKER}");`, 'formatted input', 20),
  fn('fgets', `fgets(${CURSOR_MARKER}, sizeof(), stdin);`),
  fn('fputs', `fputs(${CURSOR_MARKER}, stdout);`),
  fn('puts', `puts(${CURSOR_MARKER});`),
  fn('getchar', 'getchar()'),
  fn('putchar', `putchar(${CURSOR_MARKER});`),
  fn('fprintf', `fprintf(${CURSOR_MARKER});`),
  fn('fscanf', `fscanf(${CURSOR_MARKER});`),
  fn('sprintf', `sprintf(${CURSOR_MARKER});`),
  fn('snprintf', `snprintf(${CURSOR_MARKER});`),
  fn('malloc', `malloc(${CURSOR_MARKER})`),
  fn('calloc', `calloc(${CURSOR_MARKER})`),
  fn('realloc', `realloc(${CURSOR_MARKER})`),
  fn('free', `free(${CURSOR_MARKER});`),
  fn('exit', `exit(${CURSOR_MARKER});`),
  fn('atoi', `atoi(${CURSOR_MARKER})`),
  fn('atof', `atof(${CURSOR_MARKER})`),
  fn('strtol', `strtol(${CURSOR_MARKER})`),
  fn('strlen', `strlen(${CURSOR_MARKER})`),
  fn('strcpy', `strcpy(${CURSOR_MARKER});`),
  fn('strncpy', `strncpy(${CURSOR_MARKER});`),
  fn('strcat', `strcat(${CURSOR_MARKER});`),
  fn('strcmp', `strcmp(${CURSOR_MARKER})`),
  fn('memcpy', `memcpy(${CURSOR_MARKER});`),
  fn('memset', `memset(${CURSOR_MARKER});`),
  fn('qsort', `qsort(${CURSOR_MARKER});`),
  fn('abs', `abs(${CURSOR_MARKER})`),
  fn('fabs', `fabs(${CURSOR_MARKER})`),
  fn('pow', `pow(${CURSOR_MARKER})`),
  fn('sqrt', `sqrt(${CURSOR_MARKER})`),
  fn('rand', 'rand()'),
  fn('srand', `srand(${CURSOR_MARKER});`),

  // Snippets
  snip('include', `#include <${CURSOR_MARKER}>`, '#include <...>', 24),
  snip('main', `int main(void) {\n  ${CURSOR_MARKER}\n  return 0;\n}`, 'main function', 24),
  snip('for', `for (int i = 0; i < ${CURSOR_MARKER}; i++) {\n  \n}`, 'for loop', 18),
  snip('if', `if (${CURSOR_MARKER}) {\n  \n}`, 'if statement', 16),
  snip('while', `while (${CURSOR_MARKER}) {\n  \n}`, 'while loop', 16),
  snip('struct', `typedef struct {\n  ${CURSOR_MARKER}\n} Name;`, 'struct template', 16),
];

const JAVA_ENTRIES: readonly RawEntry[] = [
  kw('abstract'),
  kw('boolean'),
  kw('break'),
  kw('byte'),
  kw('case'),
  kw('catch'),
  kw('char'),
  kw('class'),
  kw('continue'),
  kw('default'),
  kw('do'),
  kw('double'),
  kw('else'),
  kw('enum'),
  kw('extends'),
  cst('false'),
  kw('final'),
  kw('finally'),
  kw('float'),
  kw('for'),
  kw('if'),
  kw('implements'),
  kw('import'),
  kw('instanceof'),
  kw('int', 18),
  kw('interface'),
  kw('long'),
  kw('new'),
  cst('null'),
  kw('package'),
  kw('private'),
  kw('protected'),
  kw('public'),
  kw('return'),
  kw('short'),
  kw('static'),
  kw('super'),
  kw('switch'),
  kw('this'),
  kw('throw'),
  kw('throws'),
  cst('true'),
  kw('try'),
  kw('void'),
  kw('while'),

  // JDK Classes & Methods
  snip('System.out.println', `System.out.println(${CURSOR_MARKER});`, 'print line', 22),
  snip('System.out.print', `System.out.print(${CURSOR_MARKER});`, 'print', 20),
  snip('System.out.printf', `System.out.printf("${CURSOR_MARKER}\\n");`, 'formatted print', 19),
  cst('System.in'),
  cst('System.err'),
  ty('String', 16),
  ty('Scanner', 16),
  ty('BufferedReader'),
  ty('InputStreamReader'),
  ty('StringBuilder'),
  ty('Arrays'),
  ty('Collections'),
  ty('List'),
  ty('ArrayList'),
  ty('LinkedList'),
  ty('Map'),
  ty('HashMap'),
  ty('Set'),
  ty('HashSet'),
  ty('Queue'),
  ty('Stack'),
  ty('Deque'),
  ty('ArrayDeque'),
  ty('Math'),
  ty('Optional'),
  ty('Stream'),
  ty('Integer'),
  ty('Double'),
  ty('Boolean'),
  fn('nextInt', 'nextInt()'),
  fn('nextLine', 'nextLine()'),
  fn('nextDouble', 'nextDouble()'),
  fn('next', 'next()'),
  fn('parseInt', `Integer.parseInt(${CURSOR_MARKER})`),
  fn('parseDouble', `Double.parseDouble(${CURSOR_MARKER})`),
  fn('length', 'length()'),
  fn('size', 'size()'),
  fn('equals', `equals(${CURSOR_MARKER})`),
  fn('toString', 'toString()'),
  fn('charAt', `charAt(${CURSOR_MARKER})`),
  fn('substring', `substring(${CURSOR_MARKER})`),
  fn('split', `split(${CURSOR_MARKER})`),
  fn('trim', 'trim()'),

  // Snippets
  snip('main', `public static void main(String[] args) {\n  ${CURSOR_MARKER}\n}`, 'main method', 24),
  snip('psvm', `public static void main(String[] args) {\n  ${CURSOR_MARKER}\n}`, 'main method', 24),
  snip('sout', `System.out.println(${CURSOR_MARKER});`, 'System.out.println()', 24),
  snip('souf', `System.out.printf("${CURSOR_MARKER}\\n");`, 'System.out.printf()', 22),
  snip('scanner', `Scanner ${CURSOR_MARKER}sc = new Scanner(System.in);`, 'Scanner from System.in', 20),
  snip('for', `for (int i = 0; i < ${CURSOR_MARKER}; i++) {\n  \n}`, 'for loop', 18),
  snip('foreach', `for (var ${CURSOR_MARKER} : ) {\n  \n}`, 'enhanced for loop', 17),
  snip('if', `if (${CURSOR_MARKER}) {\n  \n}`, 'if statement', 16),
  snip('try', `try {\n  ${CURSOR_MARKER}\n} catch (Exception e) {\n  \n}`, 'try-catch block', 16),
  snip('class', `public class ${CURSOR_MARKER} {\n  \n}`, 'class template', 16),
];

const GO_ENTRIES: readonly RawEntry[] = [
  kw('break'),
  kw('case'),
  kw('chan'),
  kw('const'),
  kw('continue'),
  kw('default'),
  kw('defer'),
  kw('else'),
  kw('fallthrough'),
  kw('for'),
  kw('func'),
  kw('go'),
  kw('goto'),
  kw('if'),
  kw('import'),
  kw('interface'),
  kw('map'),
  kw('package'),
  kw('range'),
  kw('return'),
  kw('select'),
  kw('struct'),
  kw('switch'),
  kw('type'),
  kw('var'),
  ty('bool'),
  ty('byte'),
  ty('error'),
  ty('float32'),
  ty('float64'),
  ty('int', 18),
  ty('int32'),
  ty('int64'),
  ty('rune'),
  ty('string', 16),
  ty('uint'),
  cst('true'),
  cst('false'),
  cst('nil'),
  cst('iota'),

  // Builtins
  fn('len', `len(${CURSOR_MARKER})`),
  fn('cap', `cap(${CURSOR_MARKER})`),
  fn('make', `make(${CURSOR_MARKER})`),
  fn('new', `new(${CURSOR_MARKER})`),
  fn('append', `append(${CURSOR_MARKER})`),
  fn('copy', `copy(${CURSOR_MARKER})`),
  fn('delete', `delete(${CURSOR_MARKER})`),
  fn('close', `close(${CURSOR_MARKER})`),
  fn('panic', `panic(${CURSOR_MARKER})`),
  fn('recover', 'recover()'),
  fn('print', `print(${CURSOR_MARKER})`),
  fn('println', `println(${CURSOR_MARKER})`),
  fn('min', `min(${CURSOR_MARKER})`),
  fn('max', `max(${CURSOR_MARKER})`),

  // Stdlib
  fn('fmt.Println', `fmt.Println(${CURSOR_MARKER})`, 'fmt print line', 22),
  fn('fmt.Printf', `fmt.Printf("${CURSOR_MARKER}\\n")`, 'fmt formatted print', 20),
  fn('fmt.Print', `fmt.Print(${CURSOR_MARKER})`, 'fmt print', 18),
  fn('fmt.Scan', `fmt.Scan(&${CURSOR_MARKER})`, 'fmt scan input', 19),
  fn('fmt.Scanln', `fmt.Scanln(&${CURSOR_MARKER})`, 'fmt scan line', 19),
  fn('fmt.Scanf', `fmt.Scanf("${CURSOR_MARKER}")`, 'fmt formatted scan', 18),
  fn('fmt.Sprintf', `fmt.Sprintf("${CURSOR_MARKER}")`, 'fmt format string', 18),
  fn('bufio.NewScanner', 'bufio.NewScanner(os.Stdin)', 'buffered stdin scanner', 18),
  cst('os.Stdin'),
  fn('strconv.Atoi', `strconv.Atoi(${CURSOR_MARKER})`),
  fn('strconv.Itoa', `strconv.Itoa(${CURSOR_MARKER})`),
  fn('strings.Split', `strings.Split(${CURSOR_MARKER})`),
  fn('strings.Join', `strings.Join(${CURSOR_MARKER})`),
  fn('strings.TrimSpace', `strings.TrimSpace(${CURSOR_MARKER})`),
  fn('sort.Ints', `sort.Ints(${CURSOR_MARKER})`),
  fn('sort.Slice', `sort.Slice(${CURSOR_MARKER})`),

  // Snippets
  snip('main', `func main() {\n\t${CURSOR_MARKER}\n}`, 'main function', 24),
  snip('func', `func ${CURSOR_MARKER}() {\n\t\n}`, 'function template', 18),
  snip('iferr', `if err != nil {\n\t${CURSOR_MARKER}return err\n}`, 'error check', 20),
];

const RUST_ENTRIES: readonly RawEntry[] = [
  kw('as'),
  kw('async'),
  kw('await'),
  kw('break'),
  kw('const'),
  kw('continue'),
  kw('crate'),
  kw('dyn'),
  kw('else'),
  kw('enum'),
  cst('false'),
  kw('fn'),
  kw('for'),
  kw('if'),
  kw('impl'),
  kw('in', 16),
  kw('let', 16),
  kw('loop'),
  kw('match'),
  kw('mod'),
  kw('move'),
  kw('mut'),
  kw('pub'),
  kw('ref'),
  kw('return'),
  kw('self'),
  ty('Self'),
  kw('static'),
  kw('struct'),
  kw('super'),
  kw('trait'),
  cst('true'),
  kw('type'),
  kw('unsafe'),
  kw('use'),
  kw('where'),
  kw('while'),

  // Types
  ty('bool'),
  ty('char'),
  ty('f32'),
  ty('f64'),
  ty('i8'),
  ty('i16'),
  ty('i32', 16),
  ty('i64'),
  ty('isize'),
  ty('str'),
  ty('String', 16),
  ty('u8'),
  ty('u32'),
  ty('u64'),
  ty('usize'),
  ty('Vec', 16),
  ty('Option'),
  ty('Result'),
  cst('Some'),
  cst('None'),
  cst('Ok'),
  cst('Err'),
  ty('HashMap'),
  ty('HashSet'),

  // Macros & stdlib
  snip('println!', `println!("${CURSOR_MARKER}");`, 'print line macro', 24),
  snip('print!', `print!("${CURSOR_MARKER}");`, 'print macro', 20),
  snip('eprintln!', `eprintln!("${CURSOR_MARKER}");`, 'stderr macro', 16),
  snip('format!', `format!("${CURSOR_MARKER}")`, 'format macro', 18),
  snip('vec!', `vec![${CURSOR_MARKER}]`, 'vec macro', 18),
  snip('panic!', `panic!("${CURSOR_MARKER}");`, 'panic macro', 14),
  snip('assert!', `assert!(${CURSOR_MARKER});`, 'assert macro', 14),
  snip('assert_eq!', `assert_eq!(${CURSOR_MARKER});`, 'assert_eq macro', 14),
  snip('dbg!', `dbg!(${CURSOR_MARKER})`, 'debug macro', 14),
  snip('todo!', 'todo!()', 'todo macro', 14),
  cst('std::io'),
  fn('std::io::stdin', 'std::io::stdin()', 'stdin handle', 18),
  fn('read_line', `read_line(&mut ${CURSOR_MARKER})`),
  fn('unwrap', 'unwrap()'),
  fn('expect', `expect("${CURSOR_MARKER}")`),
  fn('unwrap_or', `unwrap_or(${CURSOR_MARKER})`),
  fn('clone', 'clone()'),
  fn('iter', 'iter()'),
  fn('into_iter', 'into_iter()'),
  fn('collect', 'collect()'),
  fn('map', `map(|${CURSOR_MARKER}| )`),
  fn('filter', `filter(|${CURSOR_MARKER}| )`),
  fn('push', `push(${CURSOR_MARKER})`),
  fn('pop', 'pop()'),
  fn('len', 'len()'),
  fn('is_empty', 'is_empty()'),
  fn('parse', 'parse()'),
  fn('trim', 'trim()'),
  fn('to_string', 'to_string()'),
  fn('from', `from(${CURSOR_MARKER})`),

  // Snippets
  snip('main', `fn main() {\n    ${CURSOR_MARKER}\n}`, 'main function', 24),
  snip('fn', `fn ${CURSOR_MARKER}() {\n    \n}`, 'function template', 18),
  snip('for', `for ${CURSOR_MARKER} in  {\n    \n}`, 'for loop', 18),
  snip('match', `match ${CURSOR_MARKER} {\n    _ => {}\n}`, 'match block', 16),
  snip('stdin', `let mut input = String::new();\nstd::io::stdin().read_line(&mut input).unwrap();${CURSOR_MARKER}`, 'read stdin line', 20),
];

const PHP_ENTRIES: readonly RawEntry[] = [
  snip('<?php', `<?php\n\n${CURSOR_MARKER}`, 'PHP opening tag', 24),
  kw('array'),
  ty('bool'),
  kw('break'),
  kw('case'),
  kw('catch'),
  kw('class'),
  kw('const'),
  kw('continue'),
  kw('default'),
  kw('do'),
  kw('echo', 18),
  kw('else'),
  kw('elseif'),
  kw('empty'),
  kw('enum'),
  cst('false'),
  kw('finally'),
  ty('float'),
  kw('fn'),
  kw('for'),
  kw('foreach'),
  kw('function'),
  kw('if'),
  kw('include'),
  kw('include_once'),
  ty('int', 18),
  kw('interface'),
  kw('isset'),
  kw('match'),
  kw('namespace'),
  kw('new'),
  cst('null'),
  kw('print'),
  kw('private'),
  kw('protected'),
  kw('public'),
  kw('require'),
  kw('require_once'),
  kw('return'),
  kw('static'),
  ty('string', 16),
  kw('switch'),
  kw('throw'),
  kw('trait'),
  cst('true'),
  kw('try'),
  kw('unset'),
  kw('use'),
  ty('void'),
  kw('while'),

  // Builtins
  fn('count', `count(${CURSOR_MARKER})`),
  fn('strlen', `strlen(${CURSOR_MARKER})`),
  fn('substr', `substr(${CURSOR_MARKER})`),
  fn('strpos', `strpos(${CURSOR_MARKER})`),
  fn('str_replace', `str_replace(${CURSOR_MARKER})`),
  fn('str_contains', `str_contains(${CURSOR_MARKER})`),
  fn('strtolower', `strtolower(${CURSOR_MARKER})`),
  fn('strtoupper', `strtoupper(${CURSOR_MARKER})`),
  fn('trim', `trim(${CURSOR_MARKER})`),
  fn('explode', `explode(${CURSOR_MARKER})`),
  fn('implode', `implode(${CURSOR_MARKER})`),
  fn('sprintf', `sprintf(${CURSOR_MARKER})`),
  fn('printf', `printf(${CURSOR_MARKER});`),
  fn('var_dump', `var_dump(${CURSOR_MARKER});`),
  fn('print_r', `print_r(${CURSOR_MARKER});`),
  fn('json_encode', `json_encode(${CURSOR_MARKER})`),
  fn('json_decode', `json_decode(${CURSOR_MARKER}, true)`),
  fn('array_push', `array_push(${CURSOR_MARKER});`),
  fn('array_pop', `array_pop(${CURSOR_MARKER})`),
  fn('array_map', `array_map(${CURSOR_MARKER})`),
  fn('array_filter', `array_filter(${CURSOR_MARKER})`),
  fn('array_reduce', `array_reduce(${CURSOR_MARKER})`),
  fn('array_merge', `array_merge(${CURSOR_MARKER})`),
  fn('array_keys', `array_keys(${CURSOR_MARKER})`),
  fn('array_values', `array_values(${CURSOR_MARKER})`),
  fn('array_sum', `array_sum(${CURSOR_MARKER})`),
  fn('in_array', `in_array(${CURSOR_MARKER})`),
  fn('sort', `sort(${CURSOR_MARKER});`),
  fn('usort', `usort(${CURSOR_MARKER});`),
  fn('range', `range(${CURSOR_MARKER})`),
  fn('min', `min(${CURSOR_MARKER})`),
  fn('max', `max(${CURSOR_MARKER})`),
  fn('abs', `abs(${CURSOR_MARKER})`),
  fn('round', `round(${CURSOR_MARKER})`),
  fn('floor', `floor(${CURSOR_MARKER})`),
  fn('ceil', `ceil(${CURSOR_MARKER})`),
  fn('readline', `readline("${CURSOR_MARKER}")`, 'read line from stdin', 20),
  fn('fgets', 'fgets(STDIN)', 'read line from STDIN', 18),
  cst('STDIN'),
  fn('intval', `intval(${CURSOR_MARKER})`),
  fn('floatval', `floatval(${CURSOR_MARKER})`),
  fn('strval', `strval(${CURSOR_MARKER})`),

  // Snippets
  snip('php', `<?php\n\n${CURSOR_MARKER}`, 'PHP opening tag', 22),
  snip('function', `function ${CURSOR_MARKER}() {\n    \n}`, 'function template', 18),
  snip('foreach', `foreach ($${CURSOR_MARKER} as $item) {\n    \n}`, 'foreach loop', 18),
  snip('for', `for ($i = 0; $i < ${CURSOR_MARKER}; $i++) {\n    \n}`, 'for loop', 17),
  snip('if', `if (${CURSOR_MARKER}) {\n    \n}`, 'if statement', 16),
  snip('class', `class ${CURSOR_MARKER} {\n    \n}`, 'class template', 16),
];

const JS_BASE_ENTRIES: readonly RawEntry[] = [
  kw('async'),
  kw('await'),
  kw('break'),
  kw('case'),
  kw('catch'),
  kw('class'),
  kw('const', 16),
  kw('continue'),
  kw('default'),
  kw('delete'),
  kw('do'),
  kw('else'),
  kw('export'),
  kw('extends'),
  cst('false'),
  kw('finally'),
  kw('for'),
  kw('function'),
  kw('if'),
  kw('import'),
  kw('in'),
  kw('instanceof'),
  kw('let', 16),
  kw('new'),
  cst('null'),
  kw('of'),
  kw('return'),
  kw('static'),
  kw('super'),
  kw('switch'),
  kw('this'),
  kw('throw'),
  cst('true'),
  kw('try'),
  kw('typeof'),
  cst('undefined'),
  kw('var'),
  kw('while'),

  // Globals & APIs
  snip('console.log', `console.log(${CURSOR_MARKER});`, 'log to console', 22),
  snip('console.error', `console.error(${CURSOR_MARKER});`, 'log error', 18),
  snip('console.warn', `console.warn(${CURSOR_MARKER});`, 'log warning', 16),
  ty('Math'),
  fn('Math.floor', `Math.floor(${CURSOR_MARKER})`),
  fn('Math.ceil', `Math.ceil(${CURSOR_MARKER})`),
  fn('Math.round', `Math.round(${CURSOR_MARKER})`),
  fn('Math.abs', `Math.abs(${CURSOR_MARKER})`),
  fn('Math.max', `Math.max(${CURSOR_MARKER})`),
  fn('Math.min', `Math.min(${CURSOR_MARKER})`),
  fn('Math.random', 'Math.random()'),
  fn('Math.sqrt', `Math.sqrt(${CURSOR_MARKER})`),
  fn('Math.pow', `Math.pow(${CURSOR_MARKER})`),
  fn('JSON.stringify', `JSON.stringify(${CURSOR_MARKER})`),
  fn('JSON.parse', `JSON.parse(${CURSOR_MARKER})`),
  ty('Promise'),
  ty('Array'),
  fn('Array.isArray', `Array.isArray(${CURSOR_MARKER})`),
  fn('Array.from', `Array.from(${CURSOR_MARKER})`),
  ty('Object'),
  fn('Object.keys', `Object.keys(${CURSOR_MARKER})`),
  fn('Object.values', `Object.values(${CURSOR_MARKER})`),
  fn('Object.entries', `Object.entries(${CURSOR_MARKER})`),
  ty('Map'),
  ty('Set'),
  ty('Date'),
  ty('RegExp'),
  fn('parseInt', `parseInt(${CURSOR_MARKER}, 10)`),
  fn('parseFloat', `parseFloat(${CURSOR_MARKER})`),
  fn('setTimeout', `setTimeout(() => {\n  ${CURSOR_MARKER}\n}, 0);`),
  fn('setInterval', `setInterval(() => {\n  ${CURSOR_MARKER}\n}, 1000);`),
  fn('fetch', `fetch(${CURSOR_MARKER})`),
  fn('map', `map((${CURSOR_MARKER}) => )`),
  fn('filter', `filter((${CURSOR_MARKER}) => )`),
  fn('reduce', `reduce((acc, ${CURSOR_MARKER}) => acc, 0)`),
  fn('forEach', `forEach((${CURSOR_MARKER}) => {\n  \n})`),
  fn('find', `find((${CURSOR_MARKER}) => )`),
  fn('includes', `includes(${CURSOR_MARKER})`),
  fn('push', `push(${CURSOR_MARKER})`),
  fn('pop', 'pop()'),
  fn('slice', `slice(${CURSOR_MARKER})`),
  fn('splice', `splice(${CURSOR_MARKER})`),
  fn('join', `join(${CURSOR_MARKER})`),
  fn('split', `split(${CURSOR_MARKER})`),
  fn('trim', 'trim()'),
  fn('replace', `replace(${CURSOR_MARKER})`),
  fn('startsWith', `startsWith(${CURSOR_MARKER})`),
  fn('endsWith', `endsWith(${CURSOR_MARKER})`),
  fn('toLowerCase', 'toLowerCase()'),
  fn('toUpperCase', 'toUpperCase()'),
];

const JS_BROWSER_ENTRIES: readonly RawEntry[] = [
  ...JS_BASE_ENTRIES,
  fn('document.querySelector', `document.querySelector('${CURSOR_MARKER}')`, 'select element', 20),
  fn('document.querySelectorAll', `document.querySelectorAll('${CURSOR_MARKER}')`, 'select elements', 18),
  fn('document.getElementById', `document.getElementById('${CURSOR_MARKER}')`, 'get element by id', 20),
  fn('document.createElement', `document.createElement('${CURSOR_MARKER}')`, 'create element', 18),
  fn('addEventListener', `addEventListener('${CURSOR_MARKER}', (e) => {\n  \n});`, 'attach listener', 18),
  cst('window'),
  cst('localStorage'),
];

const NODE_ENTRIES: readonly RawEntry[] = [
  ...JS_BASE_ENTRIES,
  cst('process.stdin'),
  cst('process.stdout'),
  cst('process.argv'),
  cst('process.env'),
  kw('readline'),
];

const TS_ENTRIES: readonly RawEntry[] = [
  ...NODE_ENTRIES,
  kw('interface', 18),
  kw('type', 16),
  kw('enum'),
  kw('readonly'),
  kw('keyof'),
  ty('unknown'),
  ty('never'),
  ty('number', 16),
  ty('string', 16),
  ty('boolean', 16),
  ty('Record'),
  ty('Partial'),
  ty('Required'),
  ty('Pick'),
  ty('Omit'),
  ty('Readonly'),
];

const PYTHON_SNIPPET_ENTRIES: readonly RawEntry[] = [
  snip('main', `if __name__ == "__main__":\n    ${CURSOR_MARKER}`, 'main entry point', 24),
  snip('def', `def ${CURSOR_MARKER}():\n    pass`, 'function definition', 20),
  snip('for', `for ${CURSOR_MARKER} in range():\n    `, 'for range loop', 18),
  snip('class', `class ${CURSOR_MARKER}:\n    def __init__(self):\n        pass`, 'class definition', 18),
  snip('with', `with open("${CURSOR_MARKER}") as f:\n    `, 'context manager', 16),
  snip('try', `try:\n    ${CURSOR_MARKER}\nexcept Exception as e:\n    print(e)`, 'try-except block', 16),
];

const ENTRIES_BY_LANGUAGE: Partial<Record<EditorLanguage, readonly RawEntry[]>> = {
  cpp: CPP_ENTRIES,
  c: C_ENTRIES,
  java: JAVA_ENTRIES,
  go: GO_ENTRIES,
  rust: RUST_ENTRIES,
  php: PHP_ENTRIES,
  js: JS_BROWSER_ENTRIES,
  nodejs: NODE_ENTRIES,
  typescript: TS_ENTRIES,
  python: PYTHON_SNIPPET_ENTRIES,
};

const LABEL_SETS = new Map<EditorLanguage, ReadonlySet<string>>();

export function getCodeCompletionLabels(language: EditorLanguage): ReadonlySet<string> {
  const cached = LABEL_SETS.get(language);
  if (cached) return cached;

  const entries = ENTRIES_BY_LANGUAGE[language] ?? [];
  const set = new Set<string>();
  for (const entry of entries) {
    set.add(entry.label.toLowerCase());
  }
  LABEL_SETS.set(language, set);
  return set;
}

function buildCompletionItem(
  entry: RawEntry,
  from: number,
  to: number,
  typedPrefix: string
): CodeCompletionItem {
  const rawInsert = entry.insert ?? entry.label;
  const markerIdx = rawInsert.indexOf(CURSOR_MARKER);
  const insertText = markerIdx !== -1 ? rawInsert.replace(CURSOR_MARKER, '') : rawInsert;
  const cursorOffset = markerIdx !== -1 ? markerIdx : insertText.length;

  const exactCase = entry.label.startsWith(typedPrefix);
  const exactWord = entry.label.toLowerCase() === typedPrefix.toLowerCase();
  const baseBoost = entry.boost ?? 10;
  const boost = baseBoost + (exactCase ? 8 : 0) + (exactWord ? 12 : 0);

  return {
    label: entry.label,
    detail: entry.detail ?? entry.type,
    from,
    to,
    insertText,
    cursorOffset,
    boost,
    type: entry.type,
  };
}

function extractToken(
  language: EditorLanguage,
  before: string
): { token: string; fromOffset: number } | null {
  let match: RegExpExecArray | null = null;

  switch (language) {
    case 'cpp':
    case 'c':
      match = /(#[A-Za-z_]*|std::[A-Za-z0-9_]*|[A-Za-z_][A-Za-z0-9_]*)$/.exec(before);
      break;
    case 'php':
      match = /(<\?[A-Za-z]*|[A-Za-z_][A-Za-z0-9_]*)$/.exec(before);
      break;
    case 'java':
    case 'go':
    case 'js':
    case 'nodejs':
    case 'typescript':
      match = /([A-Za-z_$][A-Za-z0-9_$.]*)$/.exec(before);
      break;
    case 'rust':
      match = /([A-Za-z_][A-Za-z0-9_:]*!?)$/.exec(before);
      break;
    case 'python':
      match = /([A-Za-z_][A-Za-z0-9_]*)$/.exec(before);
      break;
    default:
      return null;
  }

  if (!match || !match[1]) return null;
  return { token: match[1], fromOffset: before.length - match[1].length };
}

function matchEntries(
  entries: readonly RawEntry[],
  query: string,
  from: number,
  to: number,
  seen: Set<string>,
  out: CodeCompletionItem[]
) {
  const lowerQuery = query.toLowerCase();
  if (!lowerQuery) return;

  for (const entry of entries) {
    if (seen.has(entry.label)) continue;
    const lowerLabel = entry.label.toLowerCase();
    if (!lowerLabel.startsWith(lowerQuery)) continue;
    if (lowerLabel === lowerQuery && (!entry.insert || entry.insert === entry.label)) continue;
    seen.add(entry.label);
    out.push(buildCompletionItem(entry, from, to, query));
  }
}

export function getCodeCompletions(
  language: EditorLanguage,
  lineText: string,
  col: number,
  lineFrom: number
): CodeCompletionResult | null {
  const entries = ENTRIES_BY_LANGUAGE[language];
  if (!entries || entries.length === 0) return null;

  const before = lineText.slice(0, col);
  const extracted = extractToken(language, before);
  if (!extracted) return null;

  const { token, fromOffset } = extracted;
  const fullFrom = lineFrom + fromOffset;
  const to = lineFrom + col;

  const seen = new Set<string>();
  const options: CodeCompletionItem[] = [];

  const hasDot =
    (language === 'java' ||
      language === 'go' ||
      language === 'js' ||
      language === 'nodejs' ||
      language === 'typescript') &&
    token.includes('.');
  const hasRustScope = language === 'rust' && (token.includes('.') || token.includes('::'));

  if (hasDot) {
    matchEntries(entries, token, fullFrom, to, seen, options);
    const lastDot = token.lastIndexOf('.');
    const member = token.slice(lastDot + 1);
    if (member && options.length === 0) {
      const memberFrom = fullFrom + lastDot + 1;
      matchEntries(
        entries.filter((e) => !e.label.includes('.')),
        member,
        memberFrom,
        to,
        seen,
        options
      );
      if (options.length > 0) {
        return { from: memberFrom, filter: true, options };
      }
    }
    return options.length > 0 ? { from: fullFrom, filter: true, options } : null;
  }

  if (hasRustScope) {
    matchEntries(entries, token, fullFrom, to, seen, options);
    const lastSep = Math.max(token.lastIndexOf('::') + 1, token.lastIndexOf('.'));
    const member = token.slice(lastSep + 1);
    if (member && options.length === 0) {
      const memberFrom = fullFrom + lastSep + 1;
      matchEntries(
        entries.filter((e) => !e.label.includes('::') && !e.label.includes('.')),
        member,
        memberFrom,
        to,
        seen,
        options
      );
      if (options.length > 0) {
        return { from: memberFrom, filter: true, options };
      }
    }
    return options.length > 0 ? { from: fullFrom, filter: true, options } : null;
  }

  matchEntries(entries, token, fullFrom, to, seen, options);
  return options.length > 0 ? { from: fullFrom, filter: true, options } : null;
}
