// Each request gets a new global scope and disposable, in-memory filesystem.
self.onmessage = async ({data:{task,commands}}) => {
  try {
    if (!['shell','git'].includes(task.runtime)) throw Error();
    importScripts(task.runtime + '.js' + self.location.search);
    const run = task.runtime === 'git' ? self.runGit : self.runShell;
    const {output,snapshot,exitCode,cases,visualFrames} = await run(task,commands);
    self.postMessage({output:output.slice(0,65536),snapshot:snapshot.slice(0,65536),exitCode,cases,...(visualFrames?{visualFrames}:{})});
  } catch {
    self.postMessage({unavailable:true});
  }
};
