/**
 * @generated SignedSource<<5d1698705c73f6d87b5021d17d1b76ce>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type PublicationResumeInput = {
  expectedPublication?: PublicationStateInput | null | undefined;
  expectedResumeId?: string | null | undefined;
  expectedRevision?: number | null | undefined;
  resumeId?: string | null | undefined;
};
export type PublicationStateInput = {
  publicUrlEnabled: boolean;
  shareToken?: string | null | undefined;
};
export type PublicationSourceSetMutation$variables = {
  input: PublicationResumeInput;
};
export type PublicationSourceSetMutation$data = {
  readonly setPublicationResume: {
    readonly id: string;
    readonly publicSnapshot: {
      readonly discoverable: boolean;
      readonly documentRevision: number;
      readonly payload: string;
      readonly publicUrlEnabled: boolean;
    } | null | undefined;
    readonly publicationResumeId: string | null | undefined;
    readonly shareToken: string | null | undefined;
  } | null | undefined;
};
export type PublicationSourceSetMutation = {
  response: PublicationSourceSetMutation$data;
  variables: PublicationSourceSetMutation$variables;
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
    "name": "setPublicationResume",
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
        "name": "publicationResumeId",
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
    "name": "PublicationSourceSetMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "PublicationSourceSetMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "43f9646a12c9dbe9a3727c0a1b06fff4",
    "id": null,
    "metadata": {},
    "name": "PublicationSourceSetMutation",
    "operationKind": "mutation",
    "text": "mutation PublicationSourceSetMutation(\n  $input: PublicationResumeInput!\n) {\n  setPublicationResume(input: $input) {\n    id\n    publicationResumeId\n    shareToken\n    publicSnapshot {\n      payload\n      documentRevision\n      discoverable\n      publicUrlEnabled\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "8b31991b4048caacf2040fb3eb29fc2f";

export default node;
