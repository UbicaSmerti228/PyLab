const assert = require("node:assert/strict");
const {runGit} = require("../labs/m4/git.js");
require("../labs/m4/git-course.js");

const {lessons, projects, assessments} = globalThis.gitCourse;
const tasks = [...lessons, ...projects, ...assessments].flatMap(group => group.tasks);
const passed = result => result.exitCode === 0 && result.cases.length && result.cases.every(test => test.passed);

async function main() {
  let brokenStarters = 0;
  for (const task of tasks) {
    const result = await runGit(task, task.solution);
    assert(passed(result), task.name + "\n" + result.output + "\n" + JSON.stringify(result.cases));
    assert(result.snapshot.includes("Коммит ← родители"), task.name);
    const empty = await runGit(task, "");
    assert(!passed(empty) && empty.snapshot, task.name + " should require an attempt");
    if (task.starter) {
      const wrong = await runGit(task, task.starter);
      assert(!passed(wrong), task.name + " starter must fail");
      brokenStarters++;
    }
  }

  const basics = lessons[0].tasks[0];
  const equivalent = await runGit(basics, "git add -- report.txt\ngit diff --cached -- report.txt");
  assert(passed(equivalent), "Equivalent commands should pass");
  const outside = await runGit(basics, "cat ../../etc/passwd\nwrite .git/HEAD bad\ngit clone https://invalid.test other");
  assert.equal(outside.exitCode, 1);
  assert.match(outside.output, /внутри рабочей копии/);
  assert.match(outside.output, /git clone origin/);
  const hostile = await runGit(basics, "write report.txt '<script>alert(1)</script>'\ncat report.txt");
  assert.match(hostile.output, /<script>alert\(1\)<\/script>/);

  const conflict = lessons.find(entry => entry.n === 17).tasks[3];
  const interrupted = await runGit(conflict, "git merge planning\ncat agenda.txt\ncat room.txt");
  assert.match(interrupted.output, /<<<<<<< main/);
  assert.match(interrupted.output, /Зал 2/);
  assert.match(interrupted.snapshot, /Слияние: agenda.txt/);
  const abort = await runGit(conflict, "git merge planning\ngit merge --abort\ngit status");
  assert.match(abort.output, /Рабочее дерево чистое/);

  const divergent = await runGit({fixture:{remote:true,clones:["peer"]}}, `
cd peer
write peer.txt 'Отправлено другим клоном'
git add peer.txt
git commit -m 'Изменение из peer'
git push origin main
cd work
write work.txt 'Локальная правка'
git add work.txt
git commit -m 'Изменение из work'
git push origin main`);
  assert.equal(divergent.exitCode, 1);
  assert.match(divergent.output, /Отказ non-fast-forward/);

  console.log(`${tasks.length} Git solutions, ${tasks.length} empty runs and ${brokenStarters} broken starters verified`);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
