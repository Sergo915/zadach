
// const transaction={
//     id: "TX1001",
//     sum: "15000",
//     currencyCode: "AMD",
//     senderName: "Aram",
//     isCompleted: true
// }
// console.log(transaction.id+" "+transaction.sum+" "+transaction.senderName);
// const bank1 = { id: "TX1001", sum: 15000 };
// const bank2 = { transactionId: "TX2002" };
// const bank3 = { operationId: "TX3003" };
// const bank4 = { amount: 5000 };
//
//
function getTransactionId(transaction) {

    if (transaction.id) {
        return transaction.id;
    }
    else if (transaction.transactionId) {
        return transaction.transactionId;
    }
    else if (transaction.operationId) {
        return transaction.operationId;
    }
    else {
        return "ID not found";
    }

}
// console.log(getTransactionId(bank1));
// console.log(getTransactionId(bank2));
// console.log(getTransactionId(bank3));
// console.log(getTransactionId(bank4));


// function firstValue(object, keys) {
//
//     for (let i = 0; i < keys.length; i++) {
//
//         let key = keys[i];
//
//         if (object[key] != null && object[key] != "") {
//             return object[key];
//         }
//
//     }
//
//     return undefined;
// }
// const bank1 = {
//     id: "TX1001",
//     amount: 15000
// };
//
// const bank2 = {
//     transactionId: "",
//     id: "TX2002",
//     amount: 0
// };
//
// const bank3 = {
//     currency: "AMD"
// };
//
// console.log(firstValue(bank1, ["transactionId", "id"]));
// // TX1001
//
// console.log(firstValue(bank2, ["transactionId", "id"]));
// // TX2002
//
// console.log(firstValue(bank2, ["amount", "sum"]));
// // 0
//
// console.log(firstValue(bank3, ["id", "operationId"]));
// // undefined

function normalizeAmount(transaction) {
    const value = firstValue(transaction, ["amount", "sum", "creditAmount"]);
    const amount = Number(value);
    if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error("Invalid amount");
    } return amount;
}

// console.log(normalizeAmount({ amount: "15000" }));
// // 15000
//
// console.log(normalizeAmount({ sum: 25000 }));
// // 25000
//
// console.log(normalizeAmount({ creditAmount: "99.50" }));
// // 99.5
//
// console.log(normalizeAmount({ amount: -100 }));
// // Error: Invalid amount
//
// console.log(normalizeAmount({ amount: "hello" }));
// // Error: Invalid amount

function firstValue(object, keys) {

    for (let i = 0; i < keys.length; i++) {

        let key = keys[i];

        if (object[key] != null && object[key] != "") {
            return object[key];
        }

    }

    return undefined;
}

const supportedCurrencies = ["AMD", "USD", "EUR", "RUB"];

function normalizeCurrency(transaction) {
    const value = firstValue(transaction, ["currency", "currencyCode"]);
    let currency=String(value?? "AMD");
    currency = currency.trim().toUpperCase();

    if (supportedCurrencies.includes(currency)){
        return currency;
    }
    throw new Error("Invalid currency")
}

// function normalizeTransactionId(transaction) {
//     const transactionId = firstValue(transaction, [
//         'transactionId',
//         'id',
//         'operationId',
//         'referenceNumber',
//         'documentNumber'
//     ]);
//
//     if (!String(transactionId ?? '').trim()) {
//         throw new Error('transactionId is required');
//     } else return (String(transactionId ?? '').trim());
// }
//ai barelavac
function normalizeTransactionId(transaction) {
    const value = firstValue(transaction, [
        'transactionId',
        'id',
        'operationId',
        'referenceNumber',
        'documentNumber'
    ]);

    const transactionId = String(value ?? '').trim();

    if (!transactionId) {
        throw new Error('transactionId is required');
    }

    return transactionId;
}

function normalizePaymentDate(transaction) {

    const value = firstValue(transaction, [
        "paymentDate",
        "transactionDate",
        "date",
        "createdAt"
    ]);

    if (value == null || value === "") {
        throw new Error("Invalid payment date");
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        throw new Error("Invalid payment date");
    }

    return date.toISOString();
}

function validationError(message) {
    const error = new Error(message);
    return error;
}

function normalizeBankTransaction(input) {

    const transactionId = normalizeTransactionId(input);

    const amount = normalizeAmount(input);

    const currency = normalizeCurrency(input);

    const paymentDate = normalizePaymentDate(input);

    return {
        ...input,
        transactionId,
        amount,
        currency,
        paymentDate,
        payerName: stringValue(firstValue(input, ['payerName', 'senderName', 'debtorName'])),
        beneficiaryName: stringValue(firstValue(input, ['beneficiaryName', 'receiverName', 'creditorName'])),
        purpose: stringValue(firstValue(input, ['purpose', 'paymentPurpose', 'description'])),
        payerDocument: stringValue(firstValue(input, ['payerDocument', 'payerTaxId', 'debtorIdentification'])),
        payerAddress: stringValue(firstValue(input, ['payerAddress', 'debtorAddress']))
    };

}
function stringValue(value) {
    return String(value ?? '').trim();
}


const bank1 = {
    transactionId: "TX2001",
    amount: 50000,
    currency: "USD",
    transactionDate: "2026-05-15",
    payerName: "David"
};

const bank2 = {
    operationId: " TX3001 ",
    creditAmount: "7500",
    currencyCode: "eur",
    createdAt: "2026-01-20",
    debtorName: "Mariam"
};

console.log("BANK 1:", normalizeBankTransaction(bank1));
console.log("BANK 2:", normalizeBankTransaction(bank2));
