let Client = require('mozu-node-sdk/client');
let constants = Client.constants;
let shipmentResourceFactory = Client.sub({
    getShipment: Client.method({
        method: constants.verbs.GET,
        url: '{+tenantPod}api/commerce/shipments/{shipmentNumber}',
    }),
    getShipments: Client.method({
        method: constants.verbs.GET,
        url: '{+tenantPod}api/commerce/shipments?filter={filter}',
    }),
    updateShipment: Client.method({
        method: constants.verbs.PUT,
        url: '{+tenantPod}api/commerce/shipments/{shipmentNumber}',
    }),
    completeWorkflowTask: Client.method({
        method: constants.verbs.PUT,
        url: '{+tenantPod}api/commerce/shipments/{shipmentNumber}/tasks/{taskName}/complete',
    }),
});

module.exports = async function (context, callback) {
    const order = context.get.order();

    const status = order.status;
    const paymentStatus = order.paymentStatus;
    const orderNumber = order.orderNumber;

    let shipmentResource = shipmentResourceFactory();
    shipmentResource.context['user-claims'] = null;
    try {
        const shipmentRes = await shipmentResource.getShipments({
            filter: `orderNumber=eq=${orderNumber}`,
        });
        if (shipmentRes._embedded.shipments.length > 0) {
            for (
                let i = 0;
                i < shipmentRes._embedded.shipments.length;
                i++
            ) {
                const shipment = shipmentRes._embedded.shipments[i];
                const { shipmentNumber, workflowState } = shipment;

                if (!shipment.readyToCapture) {
                    shipment.readyToCapture = true;
                    try {
                        await shipmentResource.updateShipment(
                            { shipmentNumber },
                            { body: shipment }
                        );
                        console.log(
                            `updated shipment #${shipmentNumber} readyToCapture flag to true`
                        );
                    } catch (e) {
                        console.log(`failed to update : ${e}`);
                    }
                }
            }
        }
    } catch (e) {
        console.error(
            `Failed to retrieve shipments for order # ${orderNumber}. ${e}`
        );
    }
    callback();
};
