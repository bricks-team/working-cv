/**
 * @generated SignedSource<<c97b9c9258d49a2e0f03901b09b6a5ae>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type SyncPublishedCvInput = {
  expectedRevision: number;
  expectedShareToken: string;
  resumeId?: string | null | undefined;
};
export type useCvMutationsSyncMutation$variables = {
  input: SyncPublishedCvInput;
};
export type useCvMutationsSyncMutation$data = {
  readonly syncPublishedCv: {
    readonly id: string;
    readonly publicSnapshot: {
      readonly discoverable: boolean;
      readonly documentRevision: number;
      readonly payload: string;
      readonly publicUrlEnabled: boolean;
    } | null | undefined;
    readonly shareToken: string | null | undefined;
  } | null | undefined;
};
export type useCvMutationsSyncMutation = {
  response: useCvMutationsSyncMutation$data;
  variables: useCvMutationsSyncMutation$variables;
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
    "name": "syncPublishedCv",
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
        "name": "shareToken",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "PublicCv",
        "kind": "LinkedField",
        "name": "publicSnapshot",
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
            "name": "documentRevision",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "discoverable",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "publicUrlEnabled",
            "storageKey": null
          }
        ],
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
    "name": "useCvMutationsSyncMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "useCvMutationsSyncMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "b838a85e2084f30c07c2b4ea6d969a26",
    "id": null,
    "metadata": {},
    "name": "useCvMutationsSyncMutation",
    "operationKind": "mutation",
    "text": "mutation useCvMutationsSyncMutation(\n  $input: SyncPublishedCvInput!\n) {\n  syncPublishedCv(input: $input) {\n    id\n    shareToken\n    publicSnapshot {\n      payload\n      documentRevision\n      discoverable\n      publicUrlEnabled\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "db32fa9838e0e87f063613c670e18259";

export default node;
