/**
 * @generated SignedSource<<d536076c2baf393f48e5719c84093f0e>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type UsernameInput = {
  username: string;
};
export type DashboardEditorChangeUsernameMutation$variables = {
  input: UsernameInput;
};
export type DashboardEditorChangeUsernameMutation$data = {
  readonly changeUsername: {
    readonly username: string;
  } | null | undefined;
};
export type DashboardEditorChangeUsernameMutation = {
  response: DashboardEditorChangeUsernameMutation$data;
  variables: DashboardEditorChangeUsernameMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "input"
  }
],
v1 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "input",
        "variableName": "input"
      }
    ],
    "concreteType": "Username",
    "kind": "LinkedField",
    "name": "changeUsername",
    "plural": false,
    "selections": [
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "username",
        "storageKey": null
      }
    ],
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "DashboardEditorChangeUsernameMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "DashboardEditorChangeUsernameMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "e82bce332393abd8753958c116db7cc5",
    "id": null,
    "metadata": {},
    "name": "DashboardEditorChangeUsernameMutation",
    "operationKind": "mutation",
    "text": "mutation DashboardEditorChangeUsernameMutation(\n  $input: UsernameInput!\n) {\n  changeUsername(input: $input) {\n    username\n  }\n}\n"
  }
};
})();

(node as any).hash = "184eadde385e839c66a4f678c978f9b7";

export default node;
