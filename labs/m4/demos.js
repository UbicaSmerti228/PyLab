// The prediction is replayed separately from scored exercises, in a fresh worker.
function predictionDemo(lesson) {
  const change=value=>({message:value,files:{'note.txt':value+'\n'}});
  const base={'note.txt':'A\n'};
  const fixture=lesson.items[0].fixture;
  const demos={
    1:['echo Linux Python'],
    2:['cd logs\ncd ..\npwd',{dirs:['logs']}],
    3:['touch draft.txt\nmv draft.txt final.txt\nls'],
    4:['grep -F ERROR app.log',{files:{'app.log':'INFO start\nERROR busy\nINFO retry\nERROR delay\nINFO ready\n'}}],
    5:['cat "daily notes.txt"',{files:{'daily notes.txt':'Один аргумент — одно имя\n'}}],
    6:['grep -F ERROR app.log | wc -l',{files:{'app.log':'ERROR busy\nINFO retry\nERROR delay\n'}}],
    7:['stat -c %a file\nchmod u+x file\nstat -c %a file',{files:{file:{text:'',mode:0o640}}}],
    8:['jobs\nkill %2\njobs',fixture],
    9:['export PATH=/opt/tools:/usr/bin\ncommand -v python3',{files:{'/opt/tools/python3':{text:'',mode:0o755}}}],
    10:['python3 -m venv .venv\nsource .venv/bin/activate\ncommand -v python3'],
    11:['python3 booking.py --room A --minutes 181\necho $?',fixture],
    12:['debug open cost.py\ndebug break 2\ndebug run\ndebug step\ndebug inspect total',fixture],
    13:['cat .gitignore',{files:{'.gitignore':'.env\n.venv/\n'}}],
    14:["write note.txt день\ngit add note.txt\nwrite note.txt вечер\ngit commit -m День\ngit show HEAD:note.txt\ncat note.txt",{base:{'note.txt':'утро\n'}}],
    15:['git log --oneline\ngit show HEAD~1:note.txt',{base,branches:{main:[change('B'),change('C')]}}],
    16:['git merge feature\ngit show main:note.txt',{base,branches:{feature:[change('B')]}}],
    17:["git merge planning\nwrite agenda.txt 'Понедельник и вторник'\ngit add agenda.txt\ngit status",
      {base:{'agenda.txt':'-\n'},branches:{main:[{message:'М',files:{'agenda.txt':'Понедельник\n'}}],planning:[{message:'В',files:{'agenda.txt':'Вторник\n'}}]}}],
    18:['git restore --staged note.txt\ncat note.txt\ngit diff',{base,staged:{'note.txt':'B\n'}}],
    19:['cd peer\nwrite note.txt B\ngit add note.txt\ngit commit -m B\ngit push origin main\ncd work\ngit fetch origin\ngit show main:note.txt\ngit show origin/main:note.txt',{base,remote:true,clones:['peer']}],
    20:['pylab host\npylab reject ssh',{transport:{trusted:'A',presented:'B'}}],
    21:['git switch -c fix-help\nwrite note.txt B\ngit add note.txt\ngit commit -m B\npylab review main fix-help',{base}],
    22:['git tag v1.0.0\nwrite note.txt B\ngit add note.txt\ngit commit -m B\ngit show v1.0.0:note.txt\ngit show main:note.txt',{base}],
    23:['git diff --staged',{base:{'limits.txt':'24\n','debug.txt':'off\n'},staged:{'limits.txt':'48\n','debug.txt':'on\n'}}],
    24:['ls\ngit clone origin clean\ncd clean\nls',{base,remote:true,dirty:{'config.txt':'local\n'}}]
  };
  const [commands,setup={}]=demos[lesson.n];
  return {commands,task:{runtime:lesson.runtime,fixture:setup}};
}
