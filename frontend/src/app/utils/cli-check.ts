/**
 * Brings in the shell that marks typed commands in Linux command PBQs (see useCommandCheck in exam-engine). Import it
 * on every page that grades those PBQs; the shell stays out of the pages that never show one.
 */
import { checkCommand, diagnoseCommand } from '../components/soc/engine/host-world';
import { useCommandCheck } from './exam-engine';

useCommandCheck((q, task, typed) => checkCommand(q.world, q.tasks[task], typed),
  (q, task, typed) => diagnoseCommand(q.world, q.tasks[task], typed));
