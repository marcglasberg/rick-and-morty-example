import { KissAction } from 'kiss-for-react';
import { Dependencies } from '../dependencies/dependencies';
import { State } from '../state/state';
import { Environment } from './environment';

/** Base action. All other actions should extend this one. */
export abstract class Action extends KissAction<State, Dependencies, Environment> {}
