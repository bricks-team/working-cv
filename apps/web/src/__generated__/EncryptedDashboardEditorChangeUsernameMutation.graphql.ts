/**
 * @generated SignedSource<<f93cf4c8c8dc770d111a9f2d669d2b3b>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type UsernameInput = {
  username: string;
};
export type EncryptedDashboardEditorChangeUsernameMutation$variables = {
  input: UsernameInput;
};
export type EncryptedDashboardEditorChangeUsernameMutation$data = {
  readonly changeUsername: {
    readonly username: string | null | undefined;
  } | null | undefined;
};
export type EncryptedDashboardEditorChangeUsernameMutation = {
  response: EncryptedDashboardEditorChangeUsernameMutation$data;
  variables: EncryptedDashboardEditorChangeUsernameMutation$variables;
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
    "name": "EncryptedDashboardEditorChangeUsernameMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "EncryptedDashboardEditorChangeUsernameMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "d706b5877e88469f28bdf6e4f3d22415",
    "id": null,
    "metadata": {},
    "name": "EncryptedDashboardEditorChangeUsernameMutation",
    "operationKind": "mutation",
    "text": "mutation EncryptedDashboardEditorChangeUsernameMutation(\n  $input: UsernameInput!\n) {\n  changeUsername(input: $input) {\n    username\n  }\n}\n"
  }
};
})();

(node as any).hash = "9c82ab6a6b64fbfed093b29b90a45c8f";

export default node;
