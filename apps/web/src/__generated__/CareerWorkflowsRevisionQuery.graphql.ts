/**
 * @generated SignedSource<<bbfe7823bdcadc80d2215608401779e9>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type CareerWorkflowsRevisionQuery$variables = {
  revision: number;
};
export type CareerWorkflowsRevisionQuery$data = {
  readonly cvRevision: {
    readonly payload: string;
    readonly revision: number;
  } | null | undefined;
};
export type CareerWorkflowsRevisionQuery = {
  response: CareerWorkflowsRevisionQuery$data;
  variables: CareerWorkflowsRevisionQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "revision"
  }
],
v1 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "revision",
        "variableName": "revision"
      }
    ],
    "concreteType": "CvDocument",
    "kind": "LinkedField",
    "name": "cvRevision",
    "plural": false,
    "selections": [
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "payload",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "revision",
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
    "name": "CareerWorkflowsRevisionQuery",
    "selections": (v1/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "CareerWorkflowsRevisionQuery",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "f448021fe96db019a7f974b4c9e91829",
    "id": null,
    "metadata": {},
    "name": "CareerWorkflowsRevisionQuery",
    "operationKind": "query",
    "text": "query CareerWorkflowsRevisionQuery(\n  $revision: Int!\n) {\n  cvRevision(revision: $revision) {\n    payload\n    revision\n  }\n}\n"
  }
};
})();

(node as any).hash = "3262375b926a200ea83abe108ef9d39e";

export default node;
