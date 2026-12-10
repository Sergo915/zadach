
1. normalize(value)

export function normalize(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .toLocaleLowerCase('hy-AM')
    .replace(/[‐‑‒–—]/gu, '-')
    .replace(/№/gu, '#')
    .replace(/\s+/gu, ' ')
    .trim();
}

Bacatrutyun. Stacvac arjeqy sarqum e text ev berum miatesak tesqi. Mecatarery darcnum e poqratar, tarber gciknery miatesak e darcnum, isk avelord bacatnery hanum e, vor texty chisht hamematvi.

2. normalizeNumber(value)

function normalizeNumber(value) {
  return normalize(value).replace(',', '.');
}

Bacatrutyun. Arjeqy anc e kacnum `normalize()`-ov, heto storakety poxarinum e ketov. Aydpes `12,5` ev `12.5` arjeqnery stanum en nuyn tesqy.

3. sumAmdVouchers(vouchers)

export function sumAmdVouchers(vouchers) {
  return vouchers
    .filter((voucher) => isAmdVoucher(voucher))
    .reduce((sum, voucher) => sum + getVoucherAmount(voucher), 0);
}

Bacatrutyun. Receipt-neri zangvacic toxnum e miayn AMD arjuytov vcharumnery, gumarum e dranc gumarnery ev veradardznum yndhanur arjeqy.

4. getDefaultStages()

export function getDefaultStages() {
  return {
    voucher: { ...TYPES.voucher.stages },
    schedule: { ...TYPES.schedule.stages }
  };
}

Bacatrutyun. Veradardznum e receipt-neri ev payment schedule-neri himnakan stage-eri patjennery. Patjeny pashtpanum e skzbnakan `TYPES` objecty uxix popoxeluc.

5. isEligibleDealForMatching(deal)

export function isEligibleDealForMatching(deal) {
  const stageId = String(deal?.STAGE_ID ?? '').toUpperCase();
  const stageSemanticId = String(deal?.STAGE_SEMANTIC_ID ?? '').toUpperCase();

  // Bitrix marks rejected/lost deals with failure semantics. They must never become
  // payment suggestions, even when apartment, name, or contact data matches.
  return stageSemanticId !== 'F' && stageId !== 'C5:LOSE';
}

Bacatrutyun. Stugum e deal-i stage-y. Ete deal-y Bitrix-um partvac kam rejected e, ayn chi ogtagorcvum matching-i hamar. Ardyunqy `true` kam `false` e.

6. parsePurpose(purpose)

export function parsePurpose(purpose = '') {
  const normalized = normalize(purpose);
  const contractDate = matchFirst(normalized, PURPOSE_PATTERNS.contractDate);
  const withoutDates = maskMatches(normalized, PURPOSE_PATTERNS.contractDate);
  const project = resolveProject(normalized);
  const projectBuilding = matchFirst(normalized, [
    /(?<!\d)(\d{1,4})\s*(?:milon\s*tower|միլոն\s*թաուեր|միլոն\s*տաուեր)(?![\p{L}\p{N}])/iu,
    /(?<![\p{L}\p{N}])(?:milon\s*tower|միլոն\s*թաուեր|միլոն\s*տաուեր)\s*(?:շենք|building|bldg?\.?)?\s*(?:թիվ|№|#|n(?:o)?\.?)?\s*(\d{1,4})(?!\d)/iu
  ]);
  const building = matchFirst(normalized, PURPOSE_PATTERNS.building);
  const apartment = matchFirst(normalized, PURPOSE_PATTERNS.apartment);
  const withoutDatesOrApartments = maskMatches(withoutDates, PURPOSE_PATTERNS.apartment);
  const addressNumber = matchFirst(withoutDatesOrApartments, PURPOSE_PATTERNS.addressNumber);
  const entrance = matchFirst(normalized, PURPOSE_PATTERNS.entrance);
  const floor = matchFirst(normalized, PURPOSE_PATTERNS.floor);
  const preliminaryNumber = matchFirst(normalized, PURPOSE_PATTERNS.preliminaryNumber);
  const registrationNumber = matchFirst(normalized, PURPOSE_PATTERNS.registrationNumber);
  const area = matchFirst(withoutDates, PURPOSE_PATTERNS.area);

  return {
    normalized,
    building: building?.[1] ?? projectBuilding?.[1] ?? null,
    apartment: apartment?.[1] ?? preliminaryNumber?.[1] ?? null,
    addressNumber: addressNumber?.[1] ?? null,
    entrance: entrance?.[1] ?? null,
    floor: floor?.[1] ?? null,
    preliminaryNumber: preliminaryNumber?.[1] ?? null,
    registrationNumber: registrationNumber?.[1] ?? null,
    contractDate: contractDate?.[1] ?? null,
    area: area?.[1]?.replace(',', '.') ?? null,
    project: project?.name ?? null
  };
}

Bacatrutyun. Bankayin ktroni textic pordzum e hanel shenqi, bnakarani, mutqi, harki, makeresi, paymanagri ev projecti tvyalnery. Texty normalize aneluc heto regex-nerov gtnum e arjeqnery ev veradardznum object.

7. filterDealsForSearch(deals, filters)

export function filterDealsForSearch(deals, { name = '', building = '', apartment = '' }) {
  const queryName = normalize(name);
  const queryNameAlt = normalize(transliterateLatinToArmenian(name));
  const queryBuilding = String(building ?? '').trim();
  const queryApartment = normalizeNumber(apartment);

  return deals.filter((deal) => {
    const haystack = deal.searchableText;
    const byName = !queryName || includesText(haystack, queryName) || (queryNameAlt && includesText(haystack, queryNameAlt));
    const byBuilding = !queryBuilding || deal.projectId === queryBuilding;
    const byApartment = !queryApartment || dealApartmentMatchesSearch(queryApartment, deal);

    return byName && byBuilding && byApartment;
  });
}

Bacatrutyun. Deal-eri zangvacy filtrum e anunov, shenqov ev bnakarani hamarov. Datark filtery chi azdum ardyunqi vra, isk veradardzvum en bolor paymannerin hamapatasxan deal-ery.

8. planScheduleUpdates(schedules, amdTotal, stages)

export function planScheduleUpdates(schedules, amdTotal, stages) {
  let available = amdTotal;
  const updates = [];

  for (const schedule of schedules) {
    const amount = Number(schedule.amount ?? 0);
    const paid = Math.min(available, amount);
    available = Math.max(available - amount, 0);
    const fields = getDesiredScheduleFields({ amount, paid, stages });

    if (shouldUpdateSchedule(schedule, fields)) {
      updates.push({ schedule, fields });
    }
  }

  return updates;
}

Bacatrutyun. Yndhanur vcharvac gumary hertov bajanum e schedule-neri vra. Amen schedule-i hamar hashvum e vcharvac masy, mnacordy ev statusy, heto veradardzvum en petqakan popoxutyunnery.

9. dealMatchesReceipt(receipt, deal)

export function dealMatchesReceipt(receipt, deal) {
  const parsed = receipt.parsed ?? {};
  const projectEvidence = getProjectDealEvidence(receipt, deal);

  if (hasApartmentConflict(parsed.apartment, deal) || projectEvidence.conflict) {
    return false;
  }

  if (env.SMART_MATCH_V2) {
    const smartEvidence = getSmartDealEvidence(receipt, deal);

    if (smartEvidence.conflict) return false;
    if (smartEvidence.matched) return true;
  }

  const haystack = deal.searchableText;
  const numberTokens = getNumberTokens(haystack);
  const buildingMatches = parsed.building ? numberTokens.has(normalizeNumber(parsed.building)) : false;
  const apartmentMatches = apartmentMatchesDeal(parsed.apartment, deal);
  const preliminaryMatches = parsed.preliminaryNumber ? numberTokens.has(normalizeNumber(parsed.preliminaryNumber)) : false;
  const areaMatches = parsed.area ? numberTokens.has(normalizeNumber(parsed.area)) : false;
  const projectMatches = projectEvidence.matched;
  const contractMatches = parsed.contractDate ? includesText(haystack, parsed.contractDate) : false;
  const payerMatches = receipt.payerName ? namesOverlap(receipt.payerName, deal.buyerName) : false;
  const apartmentOnlyMatches = isUnscopedApartmentMatch(parsed, deal);

  return (
    apartmentOnlyMatches ||
    (buildingMatches && apartmentMatches) ||
    (buildingMatches && preliminaryMatches) ||
    (projectMatches && (apartmentMatches || preliminaryMatches || areaMatches || contractMatches)) ||
    (payerMatches && (buildingMatches || apartmentMatches || projectMatches))
  );
}

Bacatrutyun. Stugum e receipt-i ev deal-i hamapatasxanutyuny՝ project, bnakaran, anun, hark, makeres ev ayl tvyalner. Hakasutyan depqum talis e `false`, bavarar hamynknumneri depqum՝ `true`.

10. getDealScheduleSummaryFields(schedules, amdTotal)

export function getDealScheduleSummaryFields(schedules, amdTotal) {
  const scheduleTotal = sumScheduleAmounts(schedules);

  return {
    [DEAL_FIELDS.scheduleIds]: schedules.map((schedule) => schedule.id),
    [DEAL_FIELDS.balance]: formatSummaryAmount(scheduleTotal - amdTotal),
    [DEAL_FIELDS.paidTotal]: formatSummaryAmount(amdTotal)
  };
}

Bacatrutyun. Hashvum e deal-i vcharvac ev mnacac gumarnery. Schedule-neric stanum e yndhanur partqy, isk `amdTotal`-y yndunum e vorpes arden vcharvac gumar.

11. createBankReceiptOnce(transaction)

async function createBankReceiptOnce(transaction) {
  const [stages, existingReceipt] = await Promise.all([
    getStages(),
    findVoucherByExternalId(transaction.transactionId)
  ]);

  if (existingReceipt) {
    return { receipt: existingReceipt, created: false };
  }

  const fields = mapBankTransactionToVoucherFields(transaction, stages);
  const result = await callBitrixMethod('crm.item.add', {
    entityTypeId: TYPES.voucher.entityTypeId,
    fields
  });

  const receipt = result.item ?? result;
  await addActivity({
    receiptId: result.item?.id ?? result.item?.ID ?? 'new',
    bankTransactionId: transaction.transactionId,
    receiptTitle: receipt.title ?? null,
    amount: transaction.amount,
    currency: transaction.currency,
    action: 'Bank receipt was created in Bitrix',
    actor: 'System'
  });

  return { receipt, created: true };
}

Bacatrutyun. Transaction ID-ov stugum e՝ poxancumy arden ka Bitrix-um, te voch. Ete ka, nor receipt chi stexcum. Ete chka, stexcum e receipt, grancum activity log-um ev veradardznum ardyunqy.

12. getSuggestions(receipt, schedules, context)

function getSuggestions(receipt, schedules, context) {
  const documentPrefix = getDocumentPrefix(receipt.payerDocument);
  const contactDeals = (context.contactDealsByDocument.get(documentPrefix) ?? [])
    .filter((deal) => !getProjectDealEvidence(receipt, deal).conflict);
  const contactDealIds = new Set(contactDeals.map((deal) => deal.id));

  const contactSuggestions = contactDeals.map((deal) => {
      const dealSchedules = getDealSchedules(deal, schedules, context.stages);
      const allDealSchedules = getAllDealSchedules(deal, schedules);

      return {
        deal: buildSuggestionDeal(deal, allDealSchedules, context.receipts, context.stages),
        scheduleIds: dealSchedules.map((schedule) => schedule.id),
        score: CONTACT_MATCH_SCORE + getDirectDealScore(receipt, deal) - 70,
        label: 'Contact Match',
        reason: 'Payer document matched a Bitrix contact'
      };
  });
  const directDealSuggestions = context.deals
    .filter((deal) => !contactDealIds.has(deal.id))
    .filter((deal) => dealMatchesReceipt(receipt, deal))
    .map((deal) => {
      const dealSchedules = getDealSchedules(deal, schedules, context.stages);
      const allDealSchedules = getAllDealSchedules(deal, schedules);

      return {
        deal: buildSuggestionDeal(deal, allDealSchedules, context.receipts, context.stages),
        scheduleIds: dealSchedules.map((schedule) => schedule.id),
        score: getDirectDealScore(receipt, deal),
        label: 'Deal Match',
        reason: deal.title
      };
    });

  return [...contactSuggestions, ...directDealSuggestions]
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
}

Bacatrutyun. Receipt-i hamar gtnum e deal-eri arajarkner. Miavorum e contact-ov ev tvyalnerov gtnvac kandidatnery, hashvum score-y, dasavorum amenabardzric depy cacr ev veradardznum arajin 10-y.

13. buildPaymentTimeline(receipts, schedules, stages)

function buildPaymentTimeline(receipts, schedules, stages) {
  const scheduleStates = schedules.map((schedule) => ({
    id: schedule.id,
    amount: Number(schedule.amount ?? 0),
    currency: schedule.currency,
    paymentDate: schedule.paymentDate,
    status: schedule.status,
    paid: 0
  }));

  return receipts.map((receipt) => {
    let available = Number(receipt.amount ?? 0);
    const allocations = [];

    for (const schedule of scheduleStates) {
      if (available <= 0) break;

      const remainingBefore = Math.max(schedule.amount - schedule.paid, 0);
      if (remainingBefore <= 0) continue;

      const paid = Math.min(available, remainingBefore);
      schedule.paid += paid;
      available -= paid;

      allocations.push({
        scheduleId: schedule.id,
        scheduleAmount: schedule.amount,
        currency: schedule.currency,
        paymentDate: schedule.paymentDate,
        paid,
        paidTotal: schedule.paid,
        remainingBefore,
        remainingAfter: Math.max(schedule.amount - schedule.paid, 0),
        closed: schedule.paid >= schedule.amount,
        statusAfter: schedule.paid >= schedule.amount ? stages.schedule.paid : stages.schedule.partial
      });
    }

    return {
      receiptId: receipt.id,
      title: receipt.bankTransactionId || receipt.bitrixTitle || `#${receipt.id}`,
      amount: receipt.amount,
      currency: receipt.currency,
      paymentDate: receipt.paymentDate || receipt.receivedAt,
      allocations,
      excess: Math.max(available, 0)
    };
  });
}

Bacatrutyun. Receipt-nern hertov bajanum e schedule-neri vra ev karucum vcharumneri jamanakagrutyun. Cuyc e talis, te vor schedule-in inchqan gumar e trvel, inchqan e mnacel ev ardyok ayn pakvel e.

14. getSmartDealEvidence(receipt, deal)

export function getSmartDealEvidence(receipt, deal) {
  const purpose = receipt.purpose ?? '';
  const projectEvidence = getProjectDealEvidence(receipt, deal);
  const find = (target, kind, minConfidence = 0) => target
    ? smartFindValue(purpose, target, {
      kind,
      allowFuzzy: kind === 'project',
      minConfidence,
      requireSemanticAnchor: true
    })
    : null;
  const project = projectEvidence.matched || find(projectEvidence.label, 'project', 0.7);
  const apartment = find(deal.apartmentNumber, 'apartment', 0.8);
  const floor = find(deal.floor, 'floor', 0.8);
  const area = find(deal.area, 'area', 0.8);
  const title = deal.title
    ? smartFindValue(purpose, deal.title, { kind: 'label', allowFuzzy: false, minConfidence: 0.95 })
    : null;
  const name = receipt.payerName && deal.buyerName
    ? namesOverlap(receipt.payerName, deal.buyerName)
    : false;
  const parsedApartment = receipt.parsed?.apartment;
  const apartmentConflict = Boolean(
    parsedApartment &&
    deal.apartmentNumber &&
    canonicalizeNumeric(parsedApartment) !== canonicalizeNumeric(deal.apartmentNumber)
  );
  const conflict = apartmentConflict || projectEvidence.conflict;
  const apartmentOnly = apartment && isUnscopedApartmentMatch(receipt.parsed, deal);

  const matched = Boolean(
    !conflict && (
      title ||
      apartmentOnly ||
      (project && apartment) ||
      (apartment && name) ||
      (apartment && (floor || area)) ||
      (project && name && (floor || area))
    )
  );
  const score = conflict
    ? 0
    : (title ? 12 : 0) + (project ? 8 : 0) + (apartment ? 10 : 0) +
      (floor ? 3 : 0) + (area ? 3 : 0) + (name ? 5 : 0);

  return { matched, conflict, score };
}

Bacatrutyun. Havaqum e receipt-i ev deal-i hamapatasxanutyuny hastatox kam merjox nshannery. Stugum e projecty, bnakarany, harky, makeresy, anuny ev title-y, heto veradardznum `matched`, `conflict` ev `score`.

15. confirmMatchOnce({ receiptId, dealId, scheduleIds })

async function confirmMatchOnce({ receiptId, dealId, scheduleIds = [] }) {
  invalidateRecentDealsCache();
  const [stages, deal, receipt] = await Promise.all([
    getStages(),
    getBitrixDeal(dealId),
    getBitrixVoucher(receiptId)
  ]);

  if (isAlreadyMatchedWithDeal(receipt, dealId, stages)) {
    const receiptIds = appendUniqueId(deal?.[DEAL_FIELDS.receiptIds], receiptId);
    await syncVoucherAmountFields(receiptId, receipt);
    const recalculation = await recalculateDealSchedules(deal, stages, receiptIds);

    return {
      id: receiptId,
      matchedDealId: dealId,
      matchedScheduleIds: scheduleIds,
      recalculation,
      alreadyMatched: true
    };
  }

  assertMatchEntities({ deal, receipt, dealId, stages });
  validateSelectedSchedules(scheduleIds, deal);

  const contactId = getDealContactId(deal);
  const previousReceiptIds = deal?.[DEAL_FIELDS.receiptIds] ?? [];
  const receiptIds = appendUniqueId(deal?.[DEAL_FIELDS.receiptIds], receiptId);
  let dealUpdated = false;
  let receiptUpdated = false;

  try {
    await updateDealReceiptIds(dealId, receiptIds);
    dealUpdated = true;

    await callBitrixMethod('crm.item.update', {
      entityTypeId: TYPES.voucher.entityTypeId,
      id: receiptId,
      fields: {
        stageId: stages.voucher.matched,
        parentId2: dealId,
        ...getVoucherAmountFields(receipt),
        ...(contactId ? { contactId } : {})
      }
    });
    receiptUpdated = true;

    const recalculation = await recalculateDealSchedules(deal, stages, receiptIds);
    await addActivity({
      receiptId,
      action: `Receipt matched with Deal #${dealId}; schedules recalculated`,
      actor: 'Manager'
    });
    invalidateRecentDealsCache();

    return {
      id: receiptId,
      matchedDealId: dealId,
      matchedScheduleIds: scheduleIds,
      recalculation
    };
  } catch (error) {
    const rollbackErrors = [];

    if (receiptUpdated) {
      await callBitrixMethod('crm.item.update', {
        entityTypeId: TYPES.voucher.entityTypeId,
        id: receiptId,
        fields: {
          stageId: receipt.stageId,
          parentId2: receipt.parentId2 ?? null,
          contactId: receipt.contactId ?? null
        }
      }).catch((rollbackError) => rollbackErrors.push(rollbackError));
    }
    if (dealUpdated) {
      await updateDealReceiptIds(dealId, previousReceiptIds)
        .catch((rollbackError) => rollbackErrors.push(rollbackError));
    }

    if (rollbackErrors.length) {
      error.message = `${error.message}; rollback failed: ${rollbackErrors.map((item) => item.message).join('; ')}`;
    }
    throw error;
  }
}

Bacatrutyun. Receipt-y deal-in kapelu himnakan gorcoxutyunn e. Bernum ev stugum e tvyalnery, receipt ID-n avelacnum deal-in, receipt-y darcnum matched ev verahashvarkum schedule-nery. Sxali depqum pordzum e rollback anel popoxutyunnery.
