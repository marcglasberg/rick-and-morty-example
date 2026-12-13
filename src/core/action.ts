import { KissAction } from 'kiss-for-react';
import { Dependencies } from './dependencies/dependencies';
import { State } from './app-state';
import { Environment } from './environment';

/** Base for actions that do not use a specialized Kiss class such as LoadPages. */
export abstract class Action extends KissAction<State, Dependencies, Environment> {}
