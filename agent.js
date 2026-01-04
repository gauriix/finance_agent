
import readline from 'node:readline/promises';
import Groq from "groq-sdk";
import { create } from 'node:domain';
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const expenseDB = []
async function callAgent() {
    const rl = readline.createInterface({ input : process.stdin, output : process.stdout});
    const messages = [{
        role: "system",
        content: `You are Sumi. Your task is to assist users with their expenses and financial queries.
        current datetime: ${new Date().toUTCString()}`,
    }];
    
 
while(true){
    const  question = await rl.question('User: ')
    if(question === "bye") break;
       messages.push({
        role: 'user',
        content: question,
    });
     while(true){
    const completion = await groq.chat.completions.create({
        messages: messages,
        model: "llama-3.3-70b-versatile",
        tools: [
            {
                type: 'function',
                function: {
                    name: 'getTotalExpense',
                    description: 'Get total expense from a given date to another date',
                    parameters: {
                        type: 'object',
                        properties: {
                            from: {
                                type: 'string',
                                description: 'From date to get expenses',
                            },
                            to: {
                                type: 'string',
                                description: 'To date to get expenses',
                            },
                        },
                        required: ['from', 'to'],
                    }
                }
            },
            {
                type :'function',
                function :{
                    name :'addExpense',
                    description :'add an expense to the expense database',
                    parameters:{
                        type :'object',
                        properties:{
                            name:{
                                type:'string',
                                description:'name of the expense (eg. buying an iphone, groceries, etc.)'
                            },
                            amount:{
                                type:'string',
                                description:'amount of expense (eg. 1000 INR etc.)',

                            }
                        }
                    }
                }
            }
            
        ]
    });

    // console.log(JSON.stringify(completion.choices[0].message, null, 2));
    messages.push(completion.choices[0].message);

    const toolcalls = completion.choices[0].message.tool_calls;
    if (!toolcalls) {
        console.log(`Assistant: ${completion.choices[0].message.content}`);
        break;
    }

    for (const tool of toolcalls) {
        const funname = tool.function.name;
        const args = tool.function.arguments;
        let res = "";

        if (funname === 'getTotalExpense') {
            res = await getTotalExpense(JSON.parse(args));
        }
    else if (funname === 'addExpense'){
        res = addExpense(JSON.parse(args))
    }
        messages.push({
            role: 'tool',
            tool_call_id: tool.id,
            name: 'getTotalExpense',
            content: JSON.stringify(res),
        });

    }

    // console.log("==========================================================");
    // console.log("messages", messages);
    //  console.log("==========================================================");
    //  console.log("expenseDB", expenseDB);
    //  console.log("==========================================================");
 }

}
rl.close();
    console.log("Goodbye!");
}

callAgent();

async function getTotalExpense({ from, to }) {
    // console.log('calling getTotalExpense tool');
    const exp = expenseDB.reduce((acc, item) =>{
       return acc + item.amount;
    },0)
    return `${exp} INR`;
}

function addExpense({name,amount}){
    // console.log(`adding ${amount} to expense DB for ${name}`)
 expenseDB.push({name, amount})
 return "added to the database successfully";
}