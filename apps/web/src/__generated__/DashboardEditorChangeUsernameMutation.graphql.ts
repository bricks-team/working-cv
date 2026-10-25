/**
 * @generated SignedSource<<3af4661cdc0ed9c59cc1e970301e5392>>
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
    readonly id: string;
    readonly username: string | null | undefined;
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
    "concreteType": "Cv",
    "kind": "LinkedField",
    "name": "changeUsername",
    "plural": false,
    "selections": [
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "id",
        "storageKey": null
      },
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
    "cacheID": "3637e1f3db21f35447d95fef4e003e0a",
    "id": null,
    "metadata": {},
    "name": "DashboardEditorChangeUsernameMutation",
    "operationKind": "mutation",
    "text": "mutation DashboardEditorChangeUsernameMutation(\n  $input: UsernameInput!\n) {\n  changeUsername(input: $input) {\n    id\n    username\n  }\n}\n"
  }
};
})();

(node as any).hash = "789e782c276abb87f312c4bb7c13d1d8";

export default node;
