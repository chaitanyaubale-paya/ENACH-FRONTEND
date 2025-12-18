// src/MandateRegistration.jsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';
const backendPort = 3000;
// The URL for your Node.js backend endpoint
const API_URL = `http://localhost:${backendPort}/api/generate-mandate-config`;


 const HARDCODED_MANDATE_DATA ={
    'tarCall': false,
            'features': {
                'showPGResponseMsg': true,
                'enableAbortResponse': true,
                'enableNewWindowFlow': true,    //for hybrid applications please disable this by passing false
                'enableExpressPay':true,
                'siDetailsAtMerchantEnd':true,
                'enableSI':true
            },
            'consumerData': {
                'merchantId': 'L1113512', //live merchant id 
                // 'deviceId': 'WEBSH2',	//possible values 'WEBSH1' and 'WEBSH2'
                'returnUrl': `http://localhost:${backendPort}/api/paynimo-response`,    //merchant response page URL
                // 'returnUrl': `http://localhost:5173/paynimoResponse`,    //merchant response page URL
                'responseHandler': 'handlePaynimoResponse',
                'paymentMode': 'all',
                // 'merchantLogoUrl': 'https://www.paynimo.com/CompanyDocs/company-logo-md.png',  //provided merchant logo will be displayed
                'merchantLogoUrl': 'https://vilajavdekar.com/images/vilas-javdekar-logo.png',  //provided merchant logo will be displayed
                'currency': 'INR',
                'consumerId': 'c9646412',  //Your unique consumer identifier to register a eMandate/eNACH
                'consumerMobileNo': '9876543210',
                'consumerEmailId': 'test@test.com',
                'txnId':  `TXN${Date.now()}`,   //Unique merchant transaction ID
                'items': [{
                    'itemId': 'FIRST',
                    'amount': '1',
                    'comAmt': '0'
                }],
                'customStyle': {
                    'PRIMARY_COLOR_CODE': '#3977b7',   //merchant primary color code
                    'SECONDARY_COLOR_CODE': '#FFFFFF',   //provide merchant's suitable color code
                    'BUTTON_COLOR_CODE_1': '#1969bb',   //merchant's button background color code
                    'BUTTON_COLOR_CODE_2': '#FFFFFF'   //provide merchant's suitable color code for button text
                },
                'accountNo': '033801540082',    //Pass this if accountNo is captured at merchant side for eMandate/eNACH
                // 'accountNo': '',    //Pass this if accountNo is captured at merchant side for eMandate/eNACH
                'accountHolderName': 'CHAITANYA AVINASH UBALE',  //Pass this if accountHolderName is captured at merchant side for ICICI eMandate & eNACH registration this is mandatory field, if not passed from merchant Customer need to enter in Checkout UI.
                // 'accountHolderName': '',  //Pass this if accountHolderName is captured at merchant side for ICICI eMandate & eNACH registration this is mandatory field, if not passed from merchant Customer need to enter in Checkout UI.
                'ifscCode': 'ICIC0000001',        //Pass this if ifscCode is captured at merchant side.
                'accountType': 'Saving',  //Required for eNACH registration this is mandatory field
                'debitStartDate': '16-12-2025',
                'debitEndDate': '31-12-2025',
                'maxAmount': '1',
                'amountType': 'M',
                'frequency': 'MNTH'	//  Available options DAIL, WEEK, MNTH, QURT, MIAN, YEAR, BIMN and ADHO
            }
        }

// --- CRITICAL: Global Response Handler Function ---
// This function bridges the external Paynimo script back to your React component's state.
const handlePaynimoResponse = (res) => {
    // Dispatches a custom event that the React component is listening for
    const event = new CustomEvent('paynimo-response', { detail: res });
    window.dispatchEvent(event);
    console.log("Mandate Status (Received from Paynimo):", res);
};

// Attach the handler to the global window object
window.handlePaynimoResponse = handlePaynimoResponse;

const MandateRegistration = () => {
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('Click button to register eNACH mandate.');

    // Effect to listen for the global response and update local state
    useEffect(() => {
        const listener = (event) => {
            const res = event.detail;
            setLoading(false);
            console.log("Mandate Status (Received in React):", res); 
            
            if (res && res.paymentMethod && res.paymentMethod.paymentTransaction) {
                const status = res.paymentMethod.paymentTransaction.statusCode;
                if (status === '0300') {
                    setMessage(`✅ Success! Mandate ID: ${res.paymentMethod.paymentTransaction.transactionId}`);
                } else if (status === '0398') {
                    setMessage('⏳ Initiated/Pending. Please check status later.');
                } else {
                    setMessage(`❌ Failed/Error. Code: ${status}, Msg: ${res.paymentMethod.paymentTransaction.statusMessage || 'Unknown Error'}`);
                }
            } else {
                setMessage('❌ Transaction Failed or User Closed Window.');
            }
        };

        window.addEventListener('paynimo-response', listener);
        return () => window.removeEventListener('paynimo-response', listener);
    }, []);

    const initiateMandate = async () => {
        setLoading(true);
        setMessage('Sending data to Node.js backend for secure token generation...');
        
        try {
            // Step 1: Call Node.js backend with the hardcoded data
            const response = await axios.post(API_URL, HARDCODED_MANDATE_DATA);
            const configJson = response.data;

            // Step 2: Set the callback name (string) as required by Paynimo
            configJson.consumerData.responseHandler = 'handlePaynimoResponse'; 

            // Step 3: Initiate Paynimo Checkout using the global script
            if (window.$ && window.$.pnCheckout) {
                setMessage('Redirecting to eNACH authentication...');
                window.$.pnCheckout(configJson);

                // Open in new window if configured
                if (configJson.features.enableNewWindowFlow && window.pnCheckoutShared) {
                    window.pnCheckoutShared.openNewWindow();
                }
            } else {
                setMessage('Error: Paynimo Checkout JS or jQuery not loaded. Check public/index.html.');
                setLoading(false);
            }

        } catch (error) {
            console.error("Error in Mandate initiation:", error);
            setMessage(`❌ Failed to connect to backend: ${error.message}`);
            setLoading(false);
        }
    };

    return (
        <div style={{ padding: '30px', maxWidth: '400px', margin: '50px auto', textAlign: 'center', border: '1px solid #ddd', borderRadius: '8px' }}>
            <h3>eNACH Mandate Initiator</h3>
            <p style={{ color: '#6c757d', marginBottom: '30px' }}>Mandate data is hardcoded in the component state.</p>
            
            <button 
                onClick={initiateMandate}
                disabled={loading} 
                style={{ 
                    padding: '12px 24px', 
                    backgroundColor: loading ? '#6c757d' : '#28a745', 
                    color: 'white', 
                    border: 'none', 
                    borderRadius: '4px', 
                    cursor: loading ? 'not-allowed' : 'pointer',
                    fontSize: '16px'
                }}
            >
                {loading ? 'Processing...' : 'Click to Register Mandate'}
            </button>
            
            {message && <p style={{ marginTop: '20px', padding: '10px', border: '1px solid', borderColor: message.includes('Success') ? 'green' : (message.includes('Failed') ? 'red' : 'blue'), backgroundColor: message.includes('Success') ? '#e9f7ef' : '#f8f9fa', borderRadius: '4px' }}>{message}</p>}
        </div>
    );
};

export default MandateRegistration;






// --- HARDCODED MANDATE DATA ---
// Replace the placeholder values with your required test/production data.
// const HARDCODED_MANDATE_DATA = {
//     // Unique Transaction/Consumer Data
//     txnId: `TXN${Date.now()}`, 
//     consumerId: 'CUST_A7890', 
//     consumerMobileNo: '9876543210',
//     consumerEmailId: 'test@example.com',
    
//     // Mandatory Mandate/Account Details (CRITICAL for Hash Generation)
//     accountNo: '',
//     accountHolderName: "",
//     ifscCode: 'ICIC0000001',
//     accountType: 'Saving',         // Required: Saving or Current
//     debitStartDate: '00-00-0000',  // Format: dd-mm-yyyy (e.g., '01-01-2026')
//     debitEndDate: '00-00-0000',    // Format: dd-mm-yyyy (e.g., '01-01-2050')
//     maxAmount: '1',           // Must be a string
//     amountType: 'M',               // M: Variable, F: Fixed
//     frequency: 'MNTH',             // MNTH, QUART, ADHO, etc.
// };