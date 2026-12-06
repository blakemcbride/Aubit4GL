Ext.define(
  'Aubit4GLWeb.Commands.RunInfo',
  {
    extend: 'Aubit4GLWeb.Commands.Base',

    statics: {
      runStack: [],
      isContextAware: false,
      execute: function (currentApplication, d) {
        // Implementation for RUNINFO command
        d.mode = parseInt(d.mode)
        d.startstop = parseInt(d.startstop)
        d.runcnt = parseInt(d.runcnt)

        if (d.mode === 1) {
          // RUN .. WITHOUT WAITING
        } else {
          if (d.startstop === 1) {
            Aubit4GLWeb.Commands.RunInfo.runStack.push(d)
            console.log('RUNINFO command executed with data:')
            console.dir(d)
            var loadingMsg = 'Running chained application: ' + d.cmd;
            console.log('App PID ' + currentApplication.pid + ': ' + loadingMsg);
            currentApplication.setLoading(loadingMsg);
          } else {
            console.log('App PID ' + currentApplication.pid + ': Chained application completed');
            // Remove this from the run stack
            if (Aubit4GLWeb.Commands.RunInfo.runStack.length > 0) {
              Aubit4GLWeb.Commands.RunInfo.runStack.pop();
            }
            currentApplication.setLoading(false)
          }
        }
      }
    }
  },
  function () {
    Aubit4GLWeb.Commands.register('RUNINFO', this)
  }
)
