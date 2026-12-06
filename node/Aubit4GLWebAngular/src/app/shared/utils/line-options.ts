import { Application, WindowState } from '../models';

/** OPTIONS ... LINE settings a newly opened window inherits from earlier OPTIONS statements */
export function inheritedLineOptions(app: Application): WindowState['lineOptions'] {
  return app._lineOptions ? { ...app._lineOptions } : undefined;
}
