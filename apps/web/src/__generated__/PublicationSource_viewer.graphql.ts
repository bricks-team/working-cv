/**
 * @generated SignedSource<<865a3f00596c87a373f5a9b35ba74357>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ReaderFragment } from 'relay-runtime';
import { FragmentRefs } from "relay-runtime";
export type PublicationSource_viewer$data = {
  readonly publicSnapshot: {
    readonly publicUrlEnabled: boolean;
  } | null | undefined;
  readonly publicationResumeId: string | null | undefined;
  readonly savedVersions: ReadonlyArray<{
    readonly id: string;
    readonly name: string;
  }>;
  readonly shareToken: string | null | undefined;
  readonly " $fragmentType": "PublicationSource_viewer";
};
export type PublicationSource_viewer$key = {
  readonly " $data"?: PublicationSource_viewer$data;
  readonly " $fragmentSpreads": FragmentRefs<"PublicationSource_viewer">;
};

const node: ReaderFragment = {
  "argumentDefinitions": [],
  "kind": "Fragment",
  "metadata": null,
  "name": "PublicationSource_viewer",
  "selections": [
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
      "concreteType": "CvVariant",
      "kind": "LinkedField",
      "name": "savedVersions",
      "plural": true,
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
          "name": "name",
          "storageKey": null
        }
      ],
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
          "name": "publicUrlEnabled",
          "storageKey": null
        }
      ],
      "storageKey": null
    }
  ],
  "type": "Cv",
  "abstractKey": null
};

(node as any).hash = "f9e78017a71ae97f8b91cd392bdb3b0c";

export default node;
