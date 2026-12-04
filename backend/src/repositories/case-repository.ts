import { randomUUID } from "node:crypto";
import type { Database as SqliteConnection } from "better-sqlite3";
import type {
  CreateOnboardingCaseInput,
  OnboardingCase,
  RiskIndicator,
  SupportingDocument,
} from "../domain/contracts.js";

type CaseRow = {
  id: string;
  created_at: string;
  customer_type: "individual" | "company";
  display_name: string;
  date_of_birth: string | null;
  identity_document_type: string;
  identity_document_reference: string;
  identity_issuing_country: string;
  identity_expires_on: string | null;
  address_line1: string;
  address_city: string;
  address_region: string | null;
  address_postal_code: string;
  address_country: string;
  relationship_type: "employment" | "company";
  organization_name: string;
  role_or_business_purpose: string;
};

type DocumentRow = {
  id: string;
  document_type: string;
  file_name: string;
  provided: number;
  notes: string | null;
};

type RiskRow = {
  id: string;
  category: string;
  level: RiskIndicator["level"];
  description: string;
};

export class CaseRepository {
  private readonly insertCaseStatement;
  private readonly insertDocumentStatement;
  private readonly insertRiskStatement;

  constructor(private readonly db: SqliteConnection) {
    this.insertCaseStatement = db.prepare(`
      INSERT INTO onboarding_cases (
        id, created_at, customer_type, display_name, date_of_birth,
        identity_document_type, identity_document_reference, identity_issuing_country, identity_expires_on,
        address_line1, address_city, address_region, address_postal_code, address_country,
        relationship_type, organization_name, role_or_business_purpose
      ) VALUES (
        @id, @createdAt, @customerType, @displayName, @dateOfBirth,
        @identityDocumentType, @identityDocumentReference, @identityIssuingCountry, @identityExpiresOn,
        @addressLine1, @addressCity, @addressRegion, @addressPostalCode, @addressCountry,
        @relationshipType, @organizationName, @roleOrBusinessPurpose
      )
    `);
    this.insertDocumentStatement = db.prepare(`
      INSERT INTO supporting_documents (id, case_id, document_type, file_name, provided, notes)
      VALUES (@id, @caseId, @documentType, @fileName, @provided, @notes)
    `);
    this.insertRiskStatement = db.prepare(`
      INSERT INTO risk_indicators (id, case_id, category, level, description)
      VALUES (@id, @caseId, @category, @level, @description)
    `);
  }

  create(input: CreateOnboardingCaseInput): OnboardingCase {
    const id = randomUUID();
    const createdAt = new Date().toISOString();
    const insertAll = this.db.transaction(() => {
      this.insertCaseStatement.run({
        id,
        createdAt,
        customerType: input.customerProfile.customerType,
        displayName: input.customerProfile.displayName,
        dateOfBirth: input.customerProfile.dateOfBirth ?? null,
        identityDocumentType: input.identityDetails.documentType,
        identityDocumentReference: input.identityDetails.documentReference,
        identityIssuingCountry: input.identityDetails.issuingCountry,
        identityExpiresOn: input.identityDetails.expiresOn ?? null,
        addressLine1: input.addressDetails.line1,
        addressCity: input.addressDetails.city,
        addressRegion: input.addressDetails.region ?? null,
        addressPostalCode: input.addressDetails.postalCode,
        addressCountry: input.addressDetails.country,
        relationshipType: input.employmentOrCompany.relationshipType,
        organizationName: input.employmentOrCompany.organizationName,
        roleOrBusinessPurpose: input.employmentOrCompany.roleOrBusinessPurpose,
      });

      for (const document of input.supportingDocuments) {
        this.insertDocumentStatement.run({
          id: randomUUID(),
          caseId: id,
          documentType: document.documentType,
          fileName: document.fileName,
          provided: document.provided ? 1 : 0,
          notes: document.notes ?? null,
        });
      }

      for (const indicator of input.riskIndicators) {
        this.insertRiskStatement.run({
          id: randomUUID(),
          caseId: id,
          category: indicator.category,
          level: indicator.level,
          description: indicator.description,
        });
      }
    });

    insertAll();
    const created = this.findById(id);
    if (!created) {
      throw new Error("Created case could not be read back from the database.");
    }
    return created;
  }

  findById(id: string): OnboardingCase | null {
    const row = this.db.prepare("SELECT * FROM onboarding_cases WHERE id = ?").get(id) as CaseRow | undefined;
    return row ? this.toDomain(row) : null;
  }

  list(): OnboardingCase[] {
    const rows = this.db.prepare("SELECT * FROM onboarding_cases ORDER BY created_at DESC, id").all() as CaseRow[];
    return rows.map((row) => this.toDomain(row));
  }

  count(): number {
    const row = this.db.prepare("SELECT COUNT(*) AS count FROM onboarding_cases").get() as { count: number };
    return row.count;
  }

  private toDomain(row: CaseRow): OnboardingCase {
    const documents = this.db.prepare(`
      SELECT id, document_type, file_name, provided, notes
      FROM supporting_documents WHERE case_id = ? ORDER BY rowid
    `).all(row.id) as DocumentRow[];
    const indicators = this.db.prepare(`
      SELECT id, category, level, description
      FROM risk_indicators WHERE case_id = ? ORDER BY rowid
    `).all(row.id) as RiskRow[];

    const supportingDocuments: SupportingDocument[] = documents.map((document) => ({
      id: document.id,
      documentType: document.document_type,
      fileName: document.file_name,
      provided: document.provided === 1,
      ...(document.notes === null ? {} : { notes: document.notes }),
    }));
    const riskIndicators: RiskIndicator[] = indicators.map((indicator) => ({
      id: indicator.id,
      category: indicator.category,
      level: indicator.level,
      description: indicator.description,
    }));

    return {
      id: row.id,
      createdAt: row.created_at,
      customerProfile: {
        customerType: row.customer_type,
        displayName: row.display_name,
        ...(row.date_of_birth === null ? {} : { dateOfBirth: row.date_of_birth }),
      },
      identityDetails: {
        documentType: row.identity_document_type,
        documentReference: row.identity_document_reference,
        issuingCountry: row.identity_issuing_country,
        ...(row.identity_expires_on === null ? {} : { expiresOn: row.identity_expires_on }),
      },
      addressDetails: {
        line1: row.address_line1,
        city: row.address_city,
        ...(row.address_region === null ? {} : { region: row.address_region }),
        postalCode: row.address_postal_code,
        country: row.address_country,
      },
      employmentOrCompany: {
        relationshipType: row.relationship_type,
        organizationName: row.organization_name,
        roleOrBusinessPurpose: row.role_or_business_purpose,
      },
      supportingDocuments,
      riskIndicators,
    };
  }
}
