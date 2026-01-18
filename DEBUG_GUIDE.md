# Debug Guide - FundChain

This guide explains how to use the debugging features added to FundChain.

## Backend Debugging

### Enable Debug Mode

Set `DEBUG=true` in `backend/.env`:

```env
DEBUG=true
PORT=5000
MONGODB_URI=mongodb://localhost:27017/fundchain
```

### What Gets Logged

1. **Request Logging**
   - All incoming requests (method, path, IP, user agent)
   - Request body (in debug mode)
   - Response status and duration

2. **Database Operations**
   - All MongoDB queries
   - Operation type (findOne, find, save, etc.)
   - Query parameters

3. **Error Logging**
   - Full error stack traces
   - Error context (request path, body, query params)
   - Error codes and names

4. **API Operations**
   - Request/response details
   - Timing information
   - Success/failure status

### Example Logs

```
[2024-01-15T10:30:00.000Z] [INFO] 🚀 Starting FundChain Backend API
[2024-01-15T10:30:00.100Z] [DEBUG] Debug mode enabled
[2024-01-15T10:30:00.200Z] [INFO] ✅ MongoDB connected successfully
[2024-01-15T10:30:00.300Z] [INFO] 🚀 Server running on port 5000
[2024-01-15T10:30:05.000Z] [INFO] [2024-01-15T10:30:05.000Z] POST /api/campaigns - IP: ::1
[2024-01-15T10:30:05.100Z] [DEBUG] Creating campaign metadata | Context: {"campaignId":1,"title":"My Campaign"}
[2024-01-15T10:30:05.200Z] [DEBUG] DB findOne | Context: {"collection":"CampaignMetadata","campaignId":1}
[2024-01-15T10:30:05.300Z] [INFO] ✅ Campaign metadata created | Context: {"campaignId":1,"duration":"300ms"}
✅ [POST] /api/campaigns - 201 - 300ms
```

## Frontend Debugging

### Enable Debug Mode

Set `VITE_DEBUG=true` in `frontend/.env`:

```env
VITE_DEBUG=true
VITE_CONTRACT_ADDRESS=0x...
VITE_RPC_URL=http://localhost:8545
VITE_API_URL=http://localhost:5000/api
```

### What Gets Logged

1. **Web3 Operations** (🔷 prefix)
   - Contract interactions
   - Transaction hashes
   - Gas usage
   - Blockchain errors

2. **API Calls** (📡 prefix)
   - HTTP requests/responses
   - Request URLs and bodies
   - Response status codes
   - Timing information

3. **General Logs**
   - Info messages
   - Warnings
   - Errors with full context

4. **Error Boundary**
   - React component errors
   - Error stack traces (in dev mode)
   - Component stack

### Example Logs

```
[2024-01-15T10:30:00.000Z] [INFO] Environment Info | Context: {"mode":"development","dev":true}
🔷 [2024-01-15T10:30:00.100Z] [WEB3] Web3 Service initialized
📡 [2024-01-15T10:30:00.200Z] [API] API Service initialized
🔷 [2024-01-15T10:30:05.000Z] [WEB3] Creating campaign | Context: {"goal":10,"durationInDays":30}
🔷 [2024-01-15T10:30:05.100Z] [WEB3] Transaction sent | Context: {"hash":"0x..."}
🔷 [2024-01-15T10:30:10.200Z] [WEB3] Transaction confirmed | Context: {"blockNumber":12345}
[2024-01-15T10:30:10.300Z] [INFO] ✅ Campaign created successfully | Context: {"campaignId":1}
📡 [2024-01-15T10:30:10.400Z] [API] POST request | Context: {"url":"http://localhost:5000/api/campaigns"}
📡 [2024-01-15T10:30:10.500Z] [API] Response received | Context: {"status":201}
```

## Debugging Common Issues

### 1. Contract Not Found

**Symptoms:**
- `Contract address not configured` error
- Web3 operations fail

**Debug Steps:**
1. Check console for: `Web3 Service initialized` log
2. Verify `VITE_CONTRACT_ADDRESS` is set in `.env`
3. Check if contract address is correct
4. Restart dev server after changing `.env`

**Logs to Check:**
```
🔷 [WEB3] Web3 Service initialized | Context: {"contractAddress":"NOT SET"}
```

### 2. MetaMask Connection Issues

**Symptoms:**
- `MetaMask not found` error
- Wallet connection fails

**Debug Steps:**
1. Check console for provider logs
2. Verify MetaMask is installed
3. Check if user rejected connection

**Logs to Check:**
```
🔷 [WEB3] Getting provider
[ERROR] MetaMask not found | Context: {"userAgent":"..."}
```

### 3. Transaction Failures

**Symptoms:**
- Transactions revert
- Gas estimation fails

**Debug Steps:**
1. Check transaction hash in logs
2. Look for error reason in logs
3. Check gas price/limit
4. Verify user has enough ETH

**Logs to Check:**
```
🔷 [WEB3] Transaction sent | Context: {"hash":"0x..."}
[ERROR] ❌ Error contributing | Context: {"errorReason":"insufficient funds"}
```

### 4. Backend API Errors

**Symptoms:**
- API requests fail
- 500 errors

**Debug Steps:**
1. Check backend logs for error details
2. Verify MongoDB connection
3. Check request/response logs
4. Look for validation errors

**Logs to Check:**
```
[ERROR] ❌ Error creating campaign metadata | Context: {"errorCode":11000}
📡 [API] Response received | Context: {"status":500}
```

### 5. MongoDB Connection Issues

**Symptoms:**
- Backend fails to start
- Database operations fail

**Debug Steps:**
1. Check MongoDB connection logs
2. Verify `MONGODB_URI` is correct
3. Check if MongoDB is running
4. Look for connection error details

**Logs to Check:**
```
[DEBUG] Attempting MongoDB connection
[ERROR] ❌ MongoDB connection error | Context: {"errorCode":"ECONNREFUSED"}
```

## Error Boundary

The frontend includes an Error Boundary that catches React errors:

- Shows user-friendly error message
- Displays error details in dev mode
- Provides "Try Again" and "Reload" buttons
- Logs errors to console for debugging

## Performance Monitoring

Both frontend and backend log timing information:

- Request/response duration
- Transaction confirmation time
- Database query duration

Look for `duration` in logs to identify slow operations.

## Tips

1. **Enable debug mode in development** - Set `DEBUG=true` and `VITE_DEBUG=true`
2. **Check console regularly** - Most issues are logged immediately
3. **Use browser DevTools** - Network tab for API calls, Console for logs
4. **Check backend terminal** - All server-side logs appear there
5. **Filter logs** - Use browser console filters (🔷 for Web3, 📡 for API)

## Disabling Debug Logs

To reduce log noise in production:

1. Set `DEBUG=false` in backend `.env`
2. Set `VITE_DEBUG=false` in frontend `.env`
3. Only errors and warnings will be logged
