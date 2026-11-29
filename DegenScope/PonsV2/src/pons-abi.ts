const tokenParams = [
  { name: 'name', type: 'string' },
  { name: 'symbol', type: 'string' },
  { name: 'logo', type: 'string' },
  { name: 'description', type: 'string' },
  {
    name: 'socials',
    type: 'tuple',
    components: [
      { name: 'twitter', type: 'string' },
      { name: 'telegram', type: 'string' },
      { name: 'discord', type: 'string' },
      { name: 'website', type: 'string' },
      { name: 'farcaster', type: 'string' },
    ],
  },
  { name: 'creatorFeeRecipient', type: 'address' },
  { name: 'creatorTaxBps', type: 'uint16' },
  { name: 'buybackEnabled', type: 'bool' },
  { name: 'expectedEconomics', type: 'bytes32' },
  { name: 'salt', type: 'bytes32' },
] as const

const launchConfigTuple = [
  { name: 'supply', type: 'uint256' },
  { name: 'curveFeeBps', type: 'uint256' },
  { name: 'phantomQuote', type: 'uint256' },
  { name: 'graduationThreshold', type: 'uint256' },
  { name: 'poolFee', type: 'uint24' },
  { name: 'tickSpacing', type: 'int24' },
  { name: 'enabled', type: 'bool' },
] as const

const launchedTokenTuple = [
  { name: 'token', type: 'address' },
  { name: 'curve', type: 'address' },
  { name: 'deployer', type: 'address' },
  { name: 'creatorFeeRecipient', type: 'address' },
  { name: 'pairToken', type: 'address' },
  { name: 'graduationThreshold', type: 'uint256' },
  { name: 'poolFee', type: 'uint24' },
  { name: 'tickSpacing', type: 'int24' },
  { name: 'creatorTaxBps', type: 'uint16' },
  { name: 'buybackEnabled', type: 'bool' },
  { name: 'phase', type: 'uint8' },
  { name: 'sweptQuote', type: 'uint256' },
  { name: 'sweptTokens', type: 'uint256' },
  { name: 'sweptAt', type: 'uint256' },
  { name: 'exists', type: 'bool' },
] as const

export const launchAndBuyAbi = [
  {
    type: 'function',
    name: 'launchAndBuy',
    stateMutability: 'payable',
    inputs: [
      { name: 'params', type: 'tuple', components: tokenParams },
      { name: 'launchConfigId', type: 'uint256' },
      { name: 'pairToken', type: 'address' },
      { name: 'quoteIn', type: 'uint256' },
      { name: 'minTokensOut', type: 'uint256' },
      { name: 'recipient', type: 'address' },
      { name: 'snipeTaxExemptions', type: 'address[]' },
    ],
    outputs: [
      { name: 'token', type: 'address' },
      { name: 'curve', type: 'address' },
      { name: 'tokensOut', type: 'uint256' },
    ],
  },
] as const

export const factoryAbi = [
  {
    type: 'function', name: 'launchForwarder', stateMutability: 'view', inputs: [],
    outputs: [{ name: '', type: 'address' }],
  },
  {
    type: 'function', name: 'launchFee', stateMutability: 'view', inputs: [],
    outputs: [{ name: '', type: 'uint256' }],
  },
  {
    type: 'function', name: 'maxCreatorTaxBps', stateMutability: 'view', inputs: [],
    outputs: [{ name: '', type: 'uint256' }],
  },
  {
    type: 'function', name: 'snipeTaxStartBps', stateMutability: 'view', inputs: [],
    outputs: [{ name: '', type: 'uint256' }],
  },
  {
    type: 'function', name: 'snipeTaxSeconds', stateMutability: 'view', inputs: [],
    outputs: [{ name: '', type: 'uint256' }],
  },
  {
    type: 'function', name: 'canLaunch', stateMutability: 'view',
    inputs: [{ name: 'launcher', type: 'address' }], outputs: [{ name: '', type: 'bool' }],
  },
  {
    type: 'function', name: 'launchConfigCount', stateMutability: 'view', inputs: [],
    outputs: [{ name: '', type: 'uint256' }],
  },
  {
    type: 'function', name: 'getLaunchConfig', stateMutability: 'view',
    inputs: [{ name: 'id', type: 'uint256' }],
    outputs: [{ name: '', type: 'tuple', components: launchConfigTuple }],
  },
  {
    type: 'function', name: 'previewLaunchEconomics', stateMutability: 'view',
    inputs: [
      { name: 'launchConfigId', type: 'uint256' },
      { name: 'pairToken', type: 'address' },
    ], outputs: [{ name: '', type: 'bytes32' }],
  },
  {
    type: 'function', name: 'getLaunchedToken', stateMutability: 'view',
    inputs: [{ name: 'token', type: 'address' }],
    outputs: [{ name: '', type: 'tuple', components: launchedTokenTuple }],
  },
  {
    type: 'event', name: 'TokenLaunched', anonymous: false,
    inputs: [
      { name: 'token', type: 'address', indexed: true },
      { name: 'curve', type: 'address', indexed: true },
      { name: 'deployer', type: 'address', indexed: true },
      { name: 'pairToken', type: 'address', indexed: false },
      { name: 'launchConfigId', type: 'uint256', indexed: false },
      { name: 'graduationThreshold', type: 'uint256', indexed: false },
    ],
  },
] as const

export const curveAbi = [
  {
    type: 'function', name: 'buy', stateMutability: 'payable',
    inputs: [
      { name: 'quoteIn', type: 'uint256' },
      { name: 'minTokensOut', type: 'uint256' },
      { name: 'recipient', type: 'address' },
    ], outputs: [{ name: 'tokensOut', type: 'uint256' }],
  },
  {
    type: 'function', name: 'token', stateMutability: 'view', inputs: [],
    outputs: [{ name: '', type: 'address' }],
  },
  {
    type: 'function', name: 'deployer', stateMutability: 'view', inputs: [],
    outputs: [{ name: '', type: 'address' }],
  },
  {
    type: 'function', name: 'pairToken', stateMutability: 'view', inputs: [],
    outputs: [{ name: '', type: 'address' }],
  },
  {
    type: 'function', name: 'isNativeQuote', stateMutability: 'view', inputs: [],
    outputs: [{ name: '', type: 'bool' }],
  },
  {
    type: 'function', name: 'getReserves', stateMutability: 'view', inputs: [],
    outputs: [
      { name: 'quoteReserve', type: 'uint256' },
      { name: 'tokenReserve', type: 'uint256' },
    ],
  },
  {
    type: 'function', name: 'feeBps', stateMutability: 'view', inputs: [],
    outputs: [{ name: '', type: 'uint256' }],
  },
  {
    type: 'function', name: 'creatorTaxBps', stateMutability: 'view', inputs: [],
    outputs: [{ name: '', type: 'uint256' }],
  },
  {
    type: 'function', name: 'sellableTokens', stateMutability: 'view', inputs: [],
    outputs: [{ name: '', type: 'uint256' }],
  },
  {
    type: 'function', name: 'readyToGraduate', stateMutability: 'view', inputs: [],
    outputs: [{ name: '', type: 'bool' }],
  },
  {
    type: 'function', name: 'graduated', stateMutability: 'view', inputs: [],
    outputs: [{ name: '', type: 'bool' }],
  },
  {
    type: 'function', name: 'launchedAt', stateMutability: 'view', inputs: [],
    outputs: [{ name: '', type: 'uint256' }],
  },
  {
    type: 'function', name: 'currentSnipeTaxBps', stateMutability: 'view',
    inputs: [{ name: 'recipient', type: 'address' }], outputs: [{ name: '', type: 'uint256' }],
  },
  {
    type: 'function', name: 'snipeTaxExempt', stateMutability: 'view',
    inputs: [{ name: 'account', type: 'address' }], outputs: [{ name: '', type: 'bool' }],
  },
  {
    type: 'event', name: 'CurveBuy', anonymous: false,
    inputs: [
      { name: 'buyer', type: 'address', indexed: true },
      { name: 'recipient', type: 'address', indexed: true },
      { name: 'quoteIn', type: 'uint256', indexed: false },
      { name: 'tokensOut', type: 'uint256', indexed: false },
      { name: 'fee', type: 'uint256', indexed: false },
      { name: 'tax', type: 'uint256', indexed: false },
    ],
  },
  {
    type: 'event', name: 'CurveBuyRefunded', anonymous: false,
    inputs: [
      { name: 'buyer', type: 'address', indexed: true },
      { name: 'refund', type: 'uint256', indexed: false },
    ],
  },
  {
    type: 'event', name: 'SnipeTaxCharged', anonymous: false,
    inputs: [
      { name: 'recipient', type: 'address', indexed: true },
      { name: 'amount', type: 'uint256', indexed: false },
    ],
  },
] as const

export const erc20Abi = [
  {
    type: 'function', name: 'name', stateMutability: 'view',
    inputs: [], outputs: [{ name: '', type: 'string' }],
  },
  {
    type: 'function', name: 'symbol', stateMutability: 'view',
    inputs: [], outputs: [{ name: '', type: 'string' }],
  },
  {
    type: 'function', name: 'balanceOf', stateMutability: 'view',
    inputs: [{ name: 'account', type: 'address' }], outputs: [{ name: '', type: 'uint256' }],
  },
] as const

export const tokenInfoAbi = [
  {
    type: 'function',
    name: 'getTokenInfo',
    stateMutability: 'view',
    inputs: [],
    outputs: [
      { name: 'tokenDeployer', type: 'address' },
      { name: 'tokenLogo', type: 'string' },
      { name: 'tokenDescription', type: 'string' },
      {
        name: 'tokenSocials',
        type: 'tuple',
        components: [
          { name: 'twitter', type: 'string' },
          { name: 'telegram', type: 'string' },
          { name: 'discord', type: 'string' },
          { name: 'website', type: 'string' },
          { name: 'farcaster', type: 'string' },
        ],
      },
    ],
  },
] as const
