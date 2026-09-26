import { graphql } from "react-relay";

export const careerWorkflowsFragment = graphql`
  fragment CareerWorkflows_viewer on Cv {
    history {
      revision
      createdAt
      source
    }
    savedVersions {
      id
      name
      locale
      updatedAt
      pdfOptions
    }
    connections {
      id
      clientName
      createdAt
      expiresAt
      lastUsedAt
      scopes
    }
  }
`;

export const revisionQuery = graphql`
  query CareerWorkflowsRevisionQuery($revision: Int!) {
    cvRevision(revision: $revision) {
      payload
      revision
    }
  }
`;

export const currentDocumentQuery = graphql`
  query CareerWorkflowsCurrentDocumentQuery {
    viewer {
      document {
        payload
        revision
      }
      ...CareerWorkflows_viewer
    }
  }
`;

export const variantQuery = graphql`
  query CareerWorkflowsVariantQuery($id: ID!) {
    cvVariant(id: $id) {
      payload
      pdfOptions
    }
  }
`;

export const restoreMutation = graphql`
  mutation CareerWorkflowsRestoreMutation($revision: Int!, $expectedRevision: Int!) {
    restoreCvRevision(revision: $revision, expectedRevision: $expectedRevision) {
      id
      document {
        payload
        version
        revision
      }
      ...CareerWorkflows_viewer
    }
  }
`;

export const saveVariantMutation = graphql`
  mutation CareerWorkflowsSaveVariantMutation(
    $name: String!
    $locale: String!
    $expectedRevision: Int!
    $pdfOptions: String
  ) {
    saveCvVariant(
      name: $name
      locale: $locale
      expectedRevision: $expectedRevision
      pdfOptions: $pdfOptions
    ) {
      id
      ...CareerWorkflows_viewer
    }
  }
`;

export const applyVariantMutation = graphql`
  mutation CareerWorkflowsApplyVariantMutation($id: ID!, $expectedRevision: Int!) {
    applyCvVariant(id: $id, expectedRevision: $expectedRevision) {
      id
      document {
        payload
        version
        revision
      }
      ...CareerWorkflows_viewer
    }
  }
`;

export const deleteVariantMutation = graphql`
  mutation CareerWorkflowsDeleteVariantMutation($id: ID!) {
    deleteCvVariant(id: $id) {
      id
      ...CareerWorkflows_viewer
    }
  }
`;

export const revokeConnectionMutation = graphql`
  mutation CareerWorkflowsRevokeConnectionMutation($id: ID!) {
    revokeOAuthConnection(id: $id) {
      id
      ...CareerWorkflows_viewer
    }
  }
`;

export const importBackupMutation = graphql`
  mutation CareerWorkflowsImportBackupMutation($input: CvDocumentInput!) {
    restoreBackupDocument(input: $input) {
      id
      document {
        payload
        version
        revision
      }
      ...CareerWorkflows_viewer
    }
  }
`;
