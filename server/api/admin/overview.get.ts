import { count, desc } from 'drizzle-orm'
import { advantages, documents, inquiries, processSteps, services } from '../../db/schema'

export default defineEventHandler(async () => {
  const db = useDb()

  const [
    serviceRows,
    stepRows,
    advantageRows,
    statusRows,
    recentInquiries,
    documentRows,
    recentDocuments,
  ] = await Promise.all([
    db.select({ isActive: services.isActive }).from(services),
    db.select({ isActive: processSteps.isActive }).from(processSteps),
    db.select({ isActive: advantages.isActive }).from(advantages),
    db
      .select({ status: inquiries.status, total: count() })
      .from(inquiries)
      .groupBy(inquiries.status),
    db
      .select()
      .from(inquiries)
      .orderBy(desc(inquiries.createdAt), desc(inquiries.id))
      .limit(5),
    db
      .select({
        type: documents.type,
        status: documents.status,
        total: documents.total,
        paidAmount: documents.paidAmount,
      })
      .from(documents),
    db
      .select({
        id: documents.id,
        type: documents.type,
        number: documents.number,
        docDate: documents.docDate,
        status: documents.status,
        customerName: documents.customerName,
        total: documents.total,
      })
      .from(documents)
      .orderBy(desc(documents.docDate), desc(documents.id))
      .limit(5),
  ])

  const byStatus = new Map(statusRows.map((row) => [row.status, Number(row.total)]))
  const newInquiries = byStatus.get('baru') || 0
  const processedInquiries = byStatus.get('diproses') || 0
  const doneInquiries = byStatus.get('selesai') || 0

  const quotationRows = documentRows.filter((row) => row.type === 'penawaran')
  const invoiceRows = documentRows.filter((row) => row.type === 'invoice')
  const openInvoices = invoiceRows.filter((row) => row.status === 'belum_bayar' || row.status === 'sebagian')
  const outstandingAmount = openInvoices.reduce(
    (sum, row) => sum + Math.max((Number(row.total) || 0) - (Number(row.paidAmount) || 0), 0),
    0,
  )

  return {
    database: 'TiDB Cloud Serverless',
    stats: {
      services: serviceRows.length,
      activeServices: serviceRows.filter((row) => Boolean(row.isActive)).length,
      steps: stepRows.length,
      activeSteps: stepRows.filter((row) => Boolean(row.isActive)).length,
      advantages: advantageRows.length,
      activeAdvantages: advantageRows.filter((row) => Boolean(row.isActive)).length,
      inquiries: newInquiries + processedInquiries + doneInquiries,
      newInquiries,
      processedInquiries,
      doneInquiries,
      quotations: quotationRows.length,
      quotationsWaiting: quotationRows.filter((row) => row.status === 'draft' || row.status === 'terkirim').length,
      approvedQuotations: quotationRows.filter((row) => row.status === 'disetujui').length,
      invoices: invoiceRows.length,
      unpaidInvoices: openInvoices.length,
      paidInvoices: invoiceRows.filter((row) => row.status === 'lunas').length,
      outstandingAmount,
    },
    recentInquiries,
    recentDocuments: recentDocuments.map((row) => ({
      ...row,
      total: Number(row.total) || 0,
    })),
  }
})
