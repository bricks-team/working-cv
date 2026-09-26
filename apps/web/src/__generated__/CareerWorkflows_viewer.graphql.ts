/**
 * @generated SignedSource<<b11a61069c640555649cbc5ebdf5af47>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ReaderFragment } from 'relay-runtime';
import { FragmentRefs } from "relay-runtime";
export type CareerWorkflows_viewer$data = {
  readonly connections: ReadonlyArray<{
    readonly clientName: string;
    readonly createdAt: string;
    readonly expiresAt: string | null | undefined;
    readonly id: string;
    readonly lastUsedAt: string | null | undefined;
    readonly scopes: ReadonlyArray<string>;
  }>;
  readonly history: ReadonlyArray<{
    readonly createdAt: string;
    readonly revision: number;
    readonly source: string;
  }>;
  readonly savedVersions: ReadonlyArray<{
    readonly id: string;
    readonly locale: string;
    readonly name: string;
    readonly pdfOptions: string | null | undefined;
    readonly updatedAt: string;
  }>;
  readonly " $fragmentType": "CareerWorkflows_viewer";
};
export type CareerWorkflows_viewer$key = {
  readonly " $data"?: CareerWorkflows_viewer$data;
  readonly " $fragmentSpreads": FragmentRefs<"CareerWorkflows_viewer">;
};

const node: ReaderFragment = (function(){
var v0 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "createdAt",
  "storageKey": null
},
v1 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
};
return {
  "argumentDefinitions": [],
  "kind": "Fragment",
  "metadata": null,
  "name": "CareerWorkflows_viewer",
  "selections": [
    {
      "alias": null,
      "args": null,
      "concreteType": "CvRevisionSummary",
      "kind": "LinkedField",
      "name": "history",
      "plural": true,
      "selections": [
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "revision",
          "storageKey": null
        },
        (v0/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "source",
          "storageKey": null
        }
      ],
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "concreteType": "CvVariant",
      "kind": "LinkedField",
      "name": "savedVersions",
      "plural": true,
      "selections": [
        (v1/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "name",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "locale",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "updatedAt",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "pdfOptions",
          "storageKey": null
        }
      ],
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "concreteType": "OAuthConnection",
      "kind": "LinkedField",
      "name": "connections",
      "plural": true,
      "selections": [
        (v1/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "clientName",
          "storageKey": null
        },
        (v0/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "expiresAt",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "lastUsedAt",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "scopes",
          "storageKey": null
        }
      ],
      "storageKey": null
    }
  ],
  "type": "Cv",
  "abstractKey": null
};
})();

(node as any).hash = "f6c25fdb39d241a547625dab9a625a58";

export default node;
