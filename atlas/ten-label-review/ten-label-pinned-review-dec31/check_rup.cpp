// Standalone RUP replay, independently written; no external checker code.
// Input: number of variables, base clause count, proof clause count, then length-prefixed clauses.
#include <algorithm>
#include <iostream>
#include <vector>
#include <stdexcept>
using namespace std;
struct Checker {
    int n;
    vector<vector<int>> clauses, watch;
    vector<int> units;
    vector<signed char> assign;
    vector<int> queue;
    bool base_empty=false;
    Checker(int n):n(n),watch(2*n+1),assign(n+1){}
    int key(int l){return l+n;}
    int val(int l){return l>0?assign[l]:-assign[-l];}
    bool enqueue(int l){int v=val(l); if(v) return v==1; assign[abs(l)]=(l>0?1:-1); queue.push_back(l); return true;}
    void push(vector<int> c){
        int i=clauses.size();clauses.push_back(move(c));auto &a=clauses.back();
        if(a.empty())base_empty=true;
        else if(a.size()==1)units.push_back(a[0]);
        else {watch[key(a[0])].push_back(i);watch[key(a[1])].push_back(i);}
    }
    bool refutes(const vector<int>& query){
        if(base_empty)return true;
        fill(assign.begin(),assign.end(),0);queue.clear();
        for(int x:query)if(!enqueue(-x))return true;
        for(int x:units)if(!enqueue(x))return true;
        for(size_t pos=0;pos<queue.size();++pos){
            int f=-queue[pos]; auto &bucket=watch[key(f)];
            for(size_t j=0;j<bucket.size();){
                int ci=bucket[j]; auto &c=clauses[ci];
                if(c[1]==f)swap(c[0],c[1]);
                if(c[0]!=f)throw logic_error("watch invariant");
                int other=c[1];
                if(val(other)>0){++j;continue;}
                size_t k=2;while(k<c.size()&&val(c[k])<0)++k;
                if(k<c.size()){
                    swap(c[0],c[k]); // c[k] was not false, hence not f
                    watch[key(c[0])].push_back(ci);bucket[j]=bucket.back();bucket.pop_back();
                }else{
                    if(!enqueue(other))return true;
                    ++j;
                }
            }
        }
        return false;
    }
};
vector<int> read_clause(int n){
    int len; if(!(cin>>len)||len<0||len>n)throw runtime_error("bad clause length");
    vector<int> c;vector<bool> seen(2*n+1);
    for(int i=0;i<len;i++){int l;if(!(cin>>l)||l==0||l>n||l< -n||seen[l+n]||seen[-l+n])throw runtime_error("bad/duplicate/complementary literal");seen[l+n]=true;c.push_back(l);}return c;
}
int main(int argc,char**argv){
    try{
        bool probe=argc==2&&string(argv[1])=="probe";
        int n,b,p; if(!(cin>>n>>b>>p)||n<1||n>5000||b<0||b>1000000||p<0||p>1000000)throw runtime_error("bad header");
        Checker checker(n);for(int i=0;i<b;i++)checker.push(read_clause(n));
        bool empty=false;
        for(int i=0;i<p;i++){
            auto c=read_clause(n);bool rup=checker.refutes(c);
            if(probe){cout<<(rup?1:0)<<'\n';continue;}
            if(!rup){cout<<"REJECT: non-RUP at addition "<<i+1<<'\n';return 1;}
            if(c.empty()) {if(i!=p-1){cout<<"REJECT: early empty\n";return 1;} empty=true;}
            checker.push(move(c));
        }
        string extra;if(cin>>extra)throw runtime_error("trailing input");
        if(probe)return 0;
        if(!empty){cout<<"REJECT: missing final empty clause\n";return 1;}
        cout<<"PASS: "<<p<<" RUP additions including final empty clause\n";return 0;
    }catch(const exception&e){cerr<<"ERROR: "<<e.what()<<'\n';return 2;}
}
