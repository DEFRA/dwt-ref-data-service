const address = {
  addressLine1: '1 Example Street',
  addressLine2: 'Example Area',
  addressLine3: 'Example County',
  town: 'Cardiff',
  county: 'South Glamorgan',
  postcode: 'CF10 1AA'
}

export const fakeWalesPermit = {
  permitNumber: 'PERMIT-001',
  issuedDate: '2024-01-01',
  permitStatus: 'Active',
  operationalStatus: 'Operational',
  operator: {
    name: 'Example Waste Operator',
    type: 'Limited Company',
    email: 'operator@example.com',
    telephone: '029 1234 5678',
    address
  },
  siteName: 'Example Site',
  siteAddress: address,
  permitType: 'Standard Rules',
  permitCategory: 'Waste',
  permitRegime: 'Environmental Permitting Regulations',
  permitLimit: 1000,
  permitLimitUnits: 'tonnes',
  authoritySource: 'Natural Resources Wales',
  wasteActivities: [
    {
      activityCode: 'ACT-01',
      activityDescription: 'Storage of waste',
      EWCCodes: ['01 01 01', '01 01 02']
    }
  ]
}

export const fakeWalesPermits = [fakeWalesPermit]
