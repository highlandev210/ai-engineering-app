// @vitest-environment node
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

// The toolkit answers that can be tried are tried here, in a temporary folder.

const answers: Record<string, { id: string; correctOption: string }[]> = JSON.parse(
  readFileSync(new URL('../src/content/answers/engineering-toolkit.json', import.meta.url), 'utf8'),
);
const answer = (lesson: string, id: string) =>
  answers[`courses/engineering-toolkit/${lesson}`].find((review) => review.id === id)!.correctOption;

let home: string;
beforeEach(() => { home = realpathSync(mkdtempSync(join(tmpdir(), 'toolkit-'))); });
afterEach(() => { rmSync(home, { recursive: true, force: true }); });

const env = () => ({
  PATH: process.env.PATH,
  HOME: home,
  LC_ALL: 'C',
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_CONFIG_SYSTEM: '/dev/null',
  GIT_AUTHOR_NAME: 'Ana', GIT_AUTHOR_EMAIL: 'ana@example.com',
  GIT_COMMITTER_NAME: 'Ana', GIT_COMMITTER_EMAIL: 'ana@example.com',
  GIT_EDITOR: 'true',
});
const run = (script: string) => {
  const { stdout, stderr, status } = spawnSync('bash', ['-c', script], { cwd: home, env: env(), encoding: 'utf8' });
  return { out: stdout.trim(), err: stderr.trim(), status };
};
/** A repository with one commit on main. */
const repo = 'git init -q -b main && echo one > count.py && echo one > README.md && git add . && git commit -qm first';

describe('01 Files and folders', () => {
  it('paths', () => {
    const layout = 'mkdir -p projects/textstats/data projects/notes notes';
    const at = (script: string) => run(`${layout}; ${script}; pwd`).out.replace(home, '/home/ana');
    expect(answer('01', 'three-up')).toBe(at('cd projects/textstats/data; cd ../../../notes'));
    expect(answer('01', 'up-then-notes')).toBe(at('cd projects; cd ../notes'));
  });
  it('the end of a file', () => {
    const command = answer('01', 'last-ten');
    const lines = run(`seq 5000 > big.txt; ${command}`).out.split('\n');
    expect([lines.length, lines[0], lines.at(-1)]).toEqual([10, '4991', '5000']);
  });
  it('copying a folder without -R', () => {
    const { err, status } = run('mkdir results; touch results/a.csv; cp results results-old');
    expect(status).not.toBe(0);
    expect(err).toMatch(/directory/);
    expect(answer('01', 'copy-results')).toMatch(/^Refuses/);
  });
  it('wildcards', () => {
    const files = 'mkdir data; touch data/scores.csv data/scores.csv.bak data/reviews.txt';
    expect(run(`${files}; rm data/*.csv; ls data`).out).toBe('reviews.txt\nscores.csv.bak');
    expect(answer('01', 'star-csv')).toBe('scores.csv only');
    expect(answer('01', 'star-and-dots')).toBe(run('mkdir d; cd d; touch .env notes.txt todo.txt; echo *').out);
  });
});

describe('02 Pipes, variables and scripts', () => {
  it('where errors go', () => {
    const { out, err } = run('bash -c "echo result; echo broke >&2; exit 1" > log.txt; cat log.txt');
    expect([out, err]).toEqual(['result', 'broke']);
    expect(answer('02', 'crash-traceback')).toBe('On your screen, and not in log.txt');
  });
  it('uniq without sort', () => {
    expect(run('printf "a\\nb\\na\\n" | uniq -c | wc -l').out.trim()).toBe('3');
    expect(run('printf "a\\nb\\na\\n" | sort | uniq -c | wc -l').out.trim()).toBe('2');
    expect(answer('02', 'missing-sort')).toContain('next to each other');
  });
  it('variables that are not exported', () => {
    expect(run(`DATA_DIR=/data; bash -c 'echo "\${DATA_DIR:-None}"'`).out).toBe(answer('02', 'not-exported'));
  });
  it('a script with no set line', () => {
    expect(run('false\necho train').out).toBe('train');
    expect(answer('02', 'no-set-line')).toMatch(/^train\.py runs anyway/);
  });
  it('sorting a file onto itself', () => {
    expect(run('printf "c\\na\\nb\\n" > names.txt; sort names.txt > names.txt; wc -c < names.txt').out.trim()).toBe('0');
    expect(answer('02', 'sort-onto-itself')).toContain('the file is empty');
  });
  it('the first match in PATH', () => {
    const make = (dir: string) => `mkdir ${dir}; printf '#!/bin/sh\\necho ${dir}\\n' > ${dir}/tool; chmod +x ${dir}/tool`;
    expect(run(`${make('first')}; ${make('second')}; PATH="$PWD/first:$PWD/second:$PATH"; tool`).out).toBe('first');
    expect(answer('02', 'path-order')).toBe('/usr/local/bin/python3');
  });
  it('set -e without pipefail', () => {
    const { out, err } = run('set -e\ngrep ERROR app.log | wc -l\necho after');
    expect(out.replace(/ /g, '')).toBe('0\nafter');
    expect(err).toMatch(/app\.log/);
    expect(answer('02', 'hidden-failure')).toContain('the script carries on');
  });
  it('no newline at the end', () => {
    expect(run('printf "a\\nb\\nc" | wc -l').out.trim()).toBe(answer('02', 'no-last-newline'));
  });
});

describe('03 Commits', () => {
  it('committing before adding', () => {
    const { out, status } = run('git init -q; touch a.py; git commit -m "First version"');
    expect(status).toBe(1);
    expect(out).toContain('nothing added to commit');
    expect(answer('03', 'commit-too-soon')).toMatch(/^Nothing is saved/);
  });
  it('editing after git add', () => {
    const { out } = run(`${repo}; echo two > count.py; echo two > README.md; git add count.py; echo three > count.py; git commit -qm x; git show HEAD:count.py; git show --format= --name-only HEAD`);
    expect(out).toBe('two\ncount.py');
    expect(answer('03', 'edited-after-add')).toBe('count.py, as it was when you ran git add');
  });
  it('counting back from HEAD', () => {
    const ids = ['2e7714c', '9a0f5b1', 'c3d8e20', '41b09fd', '7c1e2a9'];
    const commits = ids.map((id) => `git commit -q --allow-empty -m ${id}`).join('; ');
    expect(answer('03', 'head-three')).toBe(run(`git init -q; ${commits}; git log -1 --format=%s HEAD~3`).out);
  });
  it('what .gitignore hides', () => {
    const files = ['data/raw/prices.csv', 'notes/data/old.csv', 'models/best.pt', 'notes/data.md'];
    const make = files.map((file) => `mkdir -p $(dirname ${file}); touch ${file}`).join('; ');
    const { out } = run(`git init -q; ${make}; printf 'data/\\n*.pt\\n' > .gitignore; git status --short -uall`);
    expect(out.split('\n').filter((line) => !line.includes('.gitignore'))).toEqual([`?? ${answer('03', 'still-listed')}`]);
  });
  it('MM', () => {
    expect(run(`${repo}; echo two > count.py; git add count.py; echo three > count.py; git status --short`).out).toBe('MM count.py');
    expect(answer('03', 'double-m')).toContain('changed again since it was staged');
  });
  it('ignoring a file that is already committed', () => {
    const { out } = run(`${repo}; echo key=1 > .env; git add .env; git commit -qm env; echo .env > .gitignore; git add .gitignore; git commit -qm ignore; git ls-files .env; git show HEAD~1:.env`);
    expect(out).toBe('.env\nkey=1');
    expect(answer('03', 'ignored-too-late')).toMatch(/^Git still tracks \.env/);
  });
  it('a commit with nothing to save, under set -e', () => {
    const { out, status } = run(`${repo}; set -e; git commit -m "Nightly results"; echo after`);
    expect(status).toBe(1);
    expect(out).not.toContain('after');
    expect(answer('03', 'nothing-to-commit')).toContain('returns 1');
  });
});

const commit = (text: string, file = 'new.txt') => `echo ${text} >> ${file}; git add .; git commit -qm ${text}`;

describe('04 Branches', () => {
  it('two labels', () => {
    const { out } = run(`${repo}; git tag start; git switch -qc fix-readme; ${commit('a')}; ${commit('b')}; git switch -q main; ${commit('c', 'other.txt')}; git rev-list --count start..fix-readme; git rev-list --count start..main; git rev-list --count main..fix-readme`);
    expect(out).toBe('2\n1\n2');
    expect(answer('04', 'two-labels')).toMatch(/^fix-readme two commits past a24cc41, and main one/);
  });
  it('merging when both branches moved, and when only one did', () => {
    const parents = (moves: string) =>
      run(`${repo}; git switch -qc feature; ${commit('f', 'f.txt')}; git switch -q main; ${moves} git merge -q feature; git log -1 --format=%p`).out.split(' ').length;
    expect(parents(`${commit('m1')}; ${commit('m2')};`)).toBe(2);
    rmSync(join(home, '.git'), { recursive: true });
    expect(parents('')).toBe(1);
    expect(answer('04', 'both-moved')).toContain('two parents');
    expect(answer('04', 'slide-forward')).toMatch(/^Nothing new/);
  });
  it('conflict markers, and finishing', () => {
    const conflict = `${repo}; git switch -qc feature; echo mine > count.py; git commit -qam mine; git switch -q main; echo theirs > count.py; git commit -qam theirs; git switch -q feature; git merge main`;
    const file = run(`${conflict} > /dev/null; cat count.py`).out;
    expect(file.split('\n').slice(0, 3)).toEqual(['<<<<<<< HEAD', 'mine', '=======']);
    expect(answer('04', 'head-side')).toMatch(/^feature’s|^feature's/);
    expect(run('echo both > count.py; git merge --continue').status).not.toBe(0);
    expect(run('git add count.py; git commit -q --no-edit; git status --short; git log -1 --format=%p').out.split(' ')).toHaveLength(2);
    expect(answer('04', 'conflict-solved')).toBe('git add count.py, then git commit');
  });
  it('what a branch is', () => {
    expect(run(`${repo}; git branch small; cat .git/refs/heads/small`).out).toMatch(/^[0-9a-f]{40}$/);
    expect(answer('04', 'new-branch-size')).toBe('One small file that holds a commit id');
  });
});

describe('05 Rebasing and remotes', () => {
  /** A server, this copy in me/, and a teammate's in them/. */
  const team = `git init -q --bare -b main server.git; git clone -q server.git me 2>/dev/null; cd me; git switch -qc main 2>/dev/null; ${commit('first')}; git push -q origin main; cd ..; git clone -q server.git them; cd me`;

  it('fetching', () => {
    const { out } = run(`${team}; (cd ../them; ${commit('t1')}; ${commit('t2')}; ${commit('t3')}; git push -q); git fetch -q; git rev-list --count main..origin/main; git log --oneline main | wc -l; cat new.txt`);
    expect(out.replace(/ /g, '')).toBe('3\n1\nfirst');
    expect(answer('05', 'fetched-three')).toBe('None yet');
    expect(answer('05', 'after-fetch')).toMatch(/^Nothing yet/);
  });
  it('new ids after a rebase', () => {
    const { out } = run(`${repo}; git switch -qc work; ${commit('a')}; ${commit('b')}; ${commit('c')}; git log --format=%h -3; git switch -q main; ${commit('m1', 'm.txt')}; ${commit('m2', 'm.txt')}; git switch -q work; git rebase -q main; git log --format=%h -3`);
    expect(new Set(out.split('\n')).size).toBe(6);
    expect(answer('05', 'three-replayed')).toBe('All three');
    expect(answer('05', 'new-ids')).toContain('parent');
  });
  it('force with lease', () => {
    const rebased = `${team}; git switch -qc work; ${commit('w', 'w.txt')}; git push -qu origin work; git commit -q --amend -m again`;
    expect(run(`${rebased}; git push -q`).status).not.toBe(0);
    expect(run('cd me; git push -q --force-with-lease').status).toBe(0);
    expect(answer('05', 'push-again')).toBe('git push --force-with-lease');
    const { status, err } = run(`cd me; (cd ../them; git fetch -q; git switch -q work; ${commit('fix')}; git push -q); git commit -q --amend -m third; git push --force-with-lease`);
    expect(status).not.toBe(0);
    expect(err).toContain('stale info');
    expect(answer('05', 'lease')).toMatch(/^The push is refused/);
  });
});

describe('06 Undoing things', () => {
  it('a soft reset', () => {
    expect(run(`${repo}; echo two > count.py; git commit -qam two; git reset -q --soft HEAD~1; git status --short`).out).toBe('M  count.py');
    expect(answer('06', 'soft-reset')).toContain('staging area');
  });
  it('a revert adds a commit', () => {
    const { out } = run(`${repo}; echo two > count.py; git commit -qam two; git revert --no-edit HEAD > /dev/null; git rev-list --count HEAD; cat count.py`);
    expect(out).toBe('3\none');
    expect(answer('06', 'shared-undo')).toBe('git revert the commit, then push');
  });
  it('the reflog after a hard reset', () => {
    const { out } = run(`${repo}; echo two > count.py; git commit -qam two; git reset -q --hard HEAD~1; git branch rescue 'HEAD@{1}'; git show rescue:count.py`);
    expect(out).toBe('two');
    expect(answer('06', 'lost-commit')).toContain('git reflog');
  });
  it('restored edits are gone', () => {
    expect(run(`${repo}; echo afternoon > count.py; git restore count.py; cat count.py; git fsck --lost-found 2>/dev/null`).out).toBe('one');
    expect(answer('06', 'restored-edits')).toMatch(/^No\./);
  });
});

describe('08 and 09 SQL', () => {
  const orders = `CREATE TABLE orders (id INTEGER PRIMARY KEY, customer_id INTEGER, placed_on TEXT, total REAL);
    INSERT INTO orders VALUES (101, 1, '2026-10-01', 40.0), (102, 2, '2026-10-02', 120.0), (103, 1, '2026-10-05', 25.5),
      (104, 3, '2026-10-06', 80.0), (105, 2, '2026-10-09', 60.0), (106, 4, '2026-10-12', 15.0), (107, 1, '2026-10-20', 99.0);
    CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT);
    INSERT INTO customers VALUES (1, 'Amara'), (2, 'Bruno'), (3, 'Chen'), (4, 'Dana'), (5, 'Emil');`;
  const db = new DatabaseSync(':memory:');
  db.exec(orders);
  const count = (query: string) => String(db.prepare(query).all().length);
  const plan = (query: string) => (db.prepare(`EXPLAIN QUERY PLAN ${query}`).all() as { detail: string }[])[0].detail;

  it('how many rows', () => {
    expect(answer('08', 'and-before-or')).toBe(count('SELECT * FROM orders WHERE customer_id = 1 OR customer_id = 2 AND total > 100'));
    expect(answer('08', 'left-join-count')).toBe(count('SELECT * FROM customers c LEFT JOIN orders o ON o.customer_id = c.id'));
    expect(answer('09', 'window-rows')).toBe(count('SELECT customer_id, SUM(total) OVER (PARTITION BY customer_id) FROM orders'));
  });
  it('a sum in WHERE', () => {
    expect(() => db.prepare('SELECT customer_id FROM orders WHERE SUM(total) > 100 GROUP BY customer_id')).toThrow(/aggregate/);
    expect(answer('08', 'sum-in-where')).toMatch(/^WHERE runs on single rows/);
  });
  it('indexes', () => {
    expect(plan('SELECT * FROM orders WHERE customer_id = 42')).toMatch(/^SCAN/);
    expect(answer('09', 'no-index')).toBe('All 10 million');
    db.exec('CREATE INDEX by_customer_day ON orders (customer_id, placed_on)');
    const searches = ["WHERE placed_on >= '2026-06-01'", 'WHERE total > 100', 'WHERE customer_id = 42']
      .filter((where) => plan(`SELECT total FROM orders ${where}`).startsWith('SEARCH'));
    expect(searches).toEqual([answer('09', 'left-column-first')]);
  });
  it('an injected OR', () => {
    const name = "x' OR '1'='1";
    expect(count(`SELECT name FROM customers WHERE name = '${name}'`)).toBe('5');
    expect(db.prepare('SELECT name FROM customers WHERE name = ?').all(name)).toHaveLength(0);
    expect(answer('09', 'injected-or')).toBe('Every row in the table');
  });
});
